package db

import "database/sql"

type User struct {
	CID           int
	Password      string
	FirstName     *string
	LastName      *string
	NetworkRating int
}

type UserRepository interface {
	// CreateUser creates a new User record.
	// The CID value is automatically populated in the provided User struct.
	//
	// The provided password must be in plaintext.
	CreateUser(*User) (err error)

	// GetUserByCID retrieves a User record by CID.
	//
	// Returns sql.ErrNoRows when no rows are found.
	GetUserByCID(cid int) (*User, error)

	// UpdateUser updates a User record by CID.
	//
	// All fields must be provided except:
	//
	// 1. Password is only updated if a non-empty string is provided.
	UpdateUser(*User) error

	// SearchUsers lists users, newest first, whose CID equals the query or whose name contains it.
	// An empty query matches everyone. Password hashes are not included.
	SearchUsers(query string, limit int, offset int) ([]*User, error)

	// VerifyPasswordHash verifies a User password hash.
	VerifyPasswordHash(plaintext string, hash string) (ok bool)
}

// scanUsers reads and closes rows of cid, first_name, last_name, network_rating.
func scanUsers(rows *sql.Rows) (users []*User, err error) {
	defer rows.Close()
	for rows.Next() {
		user := &User{}
		if err = rows.Scan(&user.CID, &user.FirstName, &user.LastName, &user.NetworkRating); err != nil {
			return
		}
		users = append(users, user)
	}
	return users, rows.Err()
}
