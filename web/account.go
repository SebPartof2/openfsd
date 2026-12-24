package main

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/renorris/openfsd/db"
	"github.com/renorris/openfsd/fsd"
)

var tooManyRequests = newAPIV1Failure("too many requests, try again in a few minutes")

// passwordKey identifies a user's current password without revealing its hash.
func passwordKey(user *db.User) string {
	sum := sha256.Sum256([]byte("password-key:" + user.Password))
	return hex.EncodeToString(sum[:16])
}

func validatePassword(password string) error {
	if len(password) < 8 {
		return errors.New("password must be at least 8 characters")
	}
	if len(password) > 72 { // bcrypt limit
		return errors.New("password must be at most 72 characters")
	}
	if strings.Contains(password, ":") { // FSD field delimiter
		return errors.New("password cannot contain colons")
	}
	return nil
}

func normalizeName(name string) (string, error) {
	name = strings.TrimSpace(name)
	if name == "" || utf8.RuneCountInString(name) > 50 {
		return "", errors.New("names must be 1 to 50 characters")
	}
	for _, r := range name {
		if r == ':' || !unicode.IsPrint(r) {
			return "", errors.New("names cannot contain colons or special characters")
		}
	}
	return name, nil
}

func writeFailure(c *gin.Context, code int, err error) {
	res := newAPIV1Failure(err.Error())
	writeAPIV1Response(c, code, &res)
}

func writeInternalError(c *gin.Context, err error) {
	slog.Error(err.Error())
	writeAPIV1Response(c, http.StatusInternalServerError, &genericAPIV1InternalServerError)
}

// registerUser lets anyone create their own account. New accounts are always Observers.
func (s *Server) registerUser(c *gin.Context) {
	type RequestBody struct {
		FirstName string `json:"first_name" binding:"required"`
		LastName  string `json:"last_name" binding:"required"`
		Password  string `json:"password" binding:"required"`
	}

	var reqBody RequestBody
	if !bindJSONOrAbort(c, &reqBody) {
		return
	}

	firstName, firstErr := normalizeName(reqBody.FirstName)
	lastName, lastErr := normalizeName(reqBody.LastName)
	for _, err := range []error{firstErr, lastErr, validatePassword(reqBody.Password)} {
		if err != nil {
			writeFailure(c, http.StatusBadRequest, err)
			return
		}
	}

	if !s.registerLimit.allow() {
		writeAPIV1Response(c, http.StatusTooManyRequests, &tooManyRequests)
		return
	}

	user := &db.User{
		Password:      reqBody.Password,
		FirstName:     &firstName,
		LastName:      &lastName,
		NetworkRating: int(fsd.NetworkRatingObserver),
	}
	if err := s.dbRepo.UserRepo.CreateUser(user); err != nil {
		writeInternalError(c, err)
		return
	}

	res := newAPIV1Success(gin.H{"cid": user.CID})
	writeAPIV1Response(c, http.StatusCreated, &res)
}

// changePassword changes the signed-in user's own password. Needs their current one.
func (s *Server) changePassword(c *gin.Context) {
	type RequestBody struct {
		CurrentPassword string `json:"current_password" binding:"required"`
		NewPassword     string `json:"new_password" binding:"required"`
	}

	var reqBody RequestBody
	if !bindJSONOrAbort(c, &reqBody) {
		return
	}

	user, err := s.dbRepo.UserRepo.GetUserByCID(getJwtContext(c).CID)
	if err != nil {
		writeInternalError(c, err)
		return
	}
	if !s.dbRepo.UserRepo.VerifyPasswordHash(reqBody.CurrentPassword, user.Password) {
		writeFailure(c, http.StatusForbidden, errors.New("current password is incorrect"))
		return
	}
	if err = validatePassword(reqBody.NewPassword); err != nil {
		writeFailure(c, http.StatusBadRequest, err)
		return
	}

	user.Password = reqBody.NewPassword
	if err = s.dbRepo.UserRepo.UpdateUser(user); err != nil {
		writeInternalError(c, err)
		return
	}
	res := newAPIV1Success(nil)
	writeAPIV1Response(c, http.StatusOK, &res)
}
