package main

import (
	"github.com/gin-gonic/gin"
	"net/http"
)

func (s *Server) handleFrontendLanding(c *gin.Context) {
	writeTemplate(c, "landing", nil)
}

// handleFrontendSebnet serves the member-facing Sebnet page. It is a standalone document which
// does not use the shared layout.
func (s *Server) handleFrontendSebnet(c *gin.Context) {
	page, err := templatesFS.ReadFile("templates/sebnet.html")
	if err != nil {
		c.AbortWithStatus(http.StatusInternalServerError)
		return
	}
	c.Data(http.StatusOK, "text/html; charset=utf-8", page)
}

func (s *Server) handleFrontendLogin(c *gin.Context) {
	writeTemplate(c, "login", nil)
}

func (s *Server) handleFrontendDashboard(c *gin.Context) {
	writeTemplate(c, "dashboard", nil)
}

func (s *Server) handleFrontendUserEditor(c *gin.Context) {
	writeTemplate(c, "usereditor", nil)
}

func (s *Server) handleFrontendConfigEditor(c *gin.Context) {
	writeTemplate(c, "configeditor", nil)
}
