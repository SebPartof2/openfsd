package fsd

import (
	"bufio"
	"context"
	"database/sql"
	"net"
	"strings"
	"testing"

	"github.com/renorris/openfsd/db"
	"github.com/stretchr/testify/require"
)

func TestAllowedClientIDs(t *testing.T) {
	sqlDb, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)
	defer sqlDb.Close()
	sqlDb.SetMaxOpenConns(1)
	require.NoError(t, db.Migrate(sqlDb))
	repo, err := db.NewRepositories(sqlDb)
	require.NoError(t, err)
	require.NoError(t, repo.UserRepo.CreateUser(&db.User{Password: "password1", NetworkRating: 1}))

	const refused = "not allowed on this network"
	swiftAndVRC := []uint16{33456, 56862}
	for name, tc := range map[string]struct {
		allowed []uint16
		ident   string
		want    string // Expected error, or empty if the login should succeed
	}{
		"swift":                   {swiftAndVRC, "$IDN1:SERVER:82b0:swift:1:0:1:1:6d6973746176", ""},
		"VRC":                     {swiftAndVRC, "$IDN1:SERVER:de1e:VRC:1:2:1:1:6d6973746176", ""},
		"VRC without a challenge": {swiftAndVRC, "$IDN1:SERVER:de1e:VRC:1:2:1:1", ""},
		"vPilot":                  {swiftAndVRC, "$IDN1:SERVER:88e4:vPilot:3:8:1:1:6d6973746176", refused},
		"no ID":                   {swiftAndVRC, "$IDN1:SERVER", refused},
		"vPilot, no restriction":  {nil, "$IDN1:SERVER:88e4:vPilot:3:8:1:1:6d6973746176", ""},
	} {
		t.Run(name, func(t *testing.T) {
			server := &Server{cfg: &ServerConfig{AllowedClientIDs: tc.allowed}, dbRepo: repo}
			ours, theirs := net.Pipe()
			defer theirs.Close()
			reply := make(chan string, 1)
			go func() {
				line, _ := bufio.NewReader(theirs).ReadString('\n')
				reply <- line
			}()

			login := tc.ident + "\r\n#APN1:SERVER:1:password1:1:100:2:Test Pilot\r\n"
			scanner := bufio.NewScanner(strings.NewReader(login))
			data, token, err := readLoginPackets(ours, scanner)
			require.NoError(t, err)
			err = server.attemptAuthentication(newClient(context.Background(), ours, scanner, data), token)
			ours.Close()

			if tc.want == "" {
				require.NoError(t, err)
			} else {
				require.Error(t, err)
				require.Contains(t, <-reply, tc.want)
			}
		})
	}
}
