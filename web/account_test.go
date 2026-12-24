package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/renorris/openfsd/db"
	"github.com/renorris/openfsd/fsd"
	"github.com/stretchr/testify/require"
)

type testAPI struct {
	t      *testing.T
	server *Server
	routes http.Handler
}

func newTestAPI(t *testing.T) *testAPI {
	gin.SetMode(gin.TestMode)
	sqlDb, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)
	t.Cleanup(func() { sqlDb.Close() })
	sqlDb.SetMaxOpenConns(1)
	require.NoError(t, db.Migrate(sqlDb))
	repo, err := db.NewRepositories(sqlDb)
	require.NoError(t, err)
	require.NoError(t, db.InitDefaultConfig(&repo.ConfigRepo))
	server, err := NewServer(&ServerConfig{}, repo)
	require.NoError(t, err)
	return &testAPI{t, server, server.setupRoutes()}
}

func (a *testAPI) call(method, path, bearer string, body gin.H) (code int, data map[string]any) {
	raw, _ := json.Marshal(body)
	req := httptest.NewRequest(method, "/api/v1"+path, bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	if bearer != "" {
		req.Header.Set("Authorization", "Bearer "+bearer)
	}
	rec := httptest.NewRecorder()
	a.routes.ServeHTTP(rec, req)
	var res struct{ Data map[string]any }
	require.NoError(a.t, json.Unmarshal(rec.Body.Bytes(), &res))
	return rec.Code, res.Data
}

func registration(password string) gin.H {
	return gin.H{"first_name": " Ada ", "last_name": "Park", "password": password, "network_rating": 12}
}

func (a *testAPI) register(password string) int {
	code, data := a.call("POST", "/user/register", "", registration(password))
	require.Equal(a.t, 201, code)
	return int(data["cid"].(float64))
}

func (a *testAPI) login(cid int, password string) (code int, access, refresh string) {
	code, data := a.call("POST", "/auth/login", "", gin.H{"cid": cid, "password": password})
	if code == 200 {
		access, refresh = data["access_token"].(string), data["refresh_token"].(string)
	}
	return
}

func TestRegister(t *testing.T) {
	a := newTestAPI(t)
	cid := a.register("password1")

	user, err := a.server.dbRepo.UserRepo.GetUserByCID(cid)
	require.NoError(t, err)
	require.Equal(t, int(fsd.NetworkRatingObserver), user.NetworkRating, "must ignore a requested rating")
	require.Equal(t, "Ada", *user.FirstName)

	for name, change := range map[string]gin.H{
		"short password": {"password": "short"},
		"long password":  {"password": strings.Repeat("a", 73)},
		"colon password": {"password": "pass:word1"},
		"blank name":     {"first_name": "  "},
		"colon name":     {"last_name": "a:b"},
	} {
		body := registration("password1")
		for k, v := range change {
			body[k] = v
		}
		code, _ := a.call("POST", "/user/register", "", body)
		require.Equal(t, 400, code, name)
	}
}

func TestRegisterRateLimit(t *testing.T) {
	a := newTestAPI(t)
	a.server.registerLimit.tokens = 1
	a.register("password1")
	code, _ := a.call("POST", "/user/register", "", registration("password1"))
	require.Equal(t, 429, code)
}

func TestFsdJwtChecksPassword(t *testing.T) {
	a := newTestAPI(t)
	cid := a.register("password1")
	for password, want := range map[string]int{"password1": 200, "wrong": 401} {
		code, _ := a.call("POST", "/fsd-jwt", "", gin.H{"cid": strconv.Itoa(cid), "password": password})
		require.Equal(t, want, code, password)
	}
}

func TestChangePassword(t *testing.T) {
	a := newTestAPI(t)
	cid := a.register("password1")
	_, access, refresh := a.login(cid, "password1")
	change := func(current, new string) int {
		code, _ := a.call("POST", "/user/changepassword", access, gin.H{"current_password": current, "new_password": new})
		return code
	}
	refreshCode := func() int {
		code, _ := a.call("POST", "/auth/refresh", "", gin.H{"refresh_token": refresh})
		return code
	}

	require.Equal(t, 403, change("wrong", "password2"))
	require.Equal(t, 400, change("password1", "short"))
	require.Equal(t, 200, refreshCode())
	require.Equal(t, 200, change("password1", "password2"))
	require.Equal(t, 401, refreshCode(), "old sessions end")

	code, _, _ := a.login(cid, "password1")
	require.Equal(t, 401, code)
	code, _, _ = a.login(cid, "password2")
	require.Equal(t, 200, code)
}

func TestSupervisorUpdateKeepsPassword(t *testing.T) {
	a := newTestAPI(t)
	name := "Admin"
	admin := &db.User{Password: "adminpass", FirstName: &name, NetworkRating: int(fsd.NetworkRatingAdministator)}
	require.NoError(t, a.server.dbRepo.UserRepo.CreateUser(admin))
	_, access, _ := a.login(admin.CID, "adminpass")
	cid := a.register("password1")

	code, _ := a.call("PATCH", "/user/update", access, gin.H{"cid": cid, "network_rating": 2})
	require.Equal(t, 200, code)
	code, _, _ = a.login(cid, "password1")
	require.Equal(t, 200, code)
	user, err := a.server.dbRepo.UserRepo.GetUserByCID(cid)
	require.NoError(t, err)
	require.Equal(t, 2, user.NetworkRating)
}
