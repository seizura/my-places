package db

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"

	"github.com/lib/pq"
)

var ErrLoginTaken = errors.New("логин уже занят")

type Users struct {
	ID    int64  `json:"id"`
	Login string `json:"login"`
	Paswd string `json:"password"`
}

func hashPassword(password string) string {
	sum := sha256.Sum256([]byte(password))
	return hex.EncodeToString(sum[:])
}

func AddUser(user *Users) (int64, error) {
	var id int64

	qwery := `insert into "my-places-schema".users (login, password) values ($1, $2) returning id`
	err := db.QueryRow(qwery, user.Login, hashPassword(user.Paswd)).Scan(&id)
	if err != nil {
		var pqErr *pq.Error
		if errors.As(err, &pqErr) && pqErr.Code == "23505" {
			return 0, ErrLoginTaken
		}
		return 0, err
	}
	return id, nil
}

func CheckUser(user *Users) (int64, error) {
	var id int64

	qwery := `select id from "my-places-schema".users where login = $1 and password = $2`
	err := db.QueryRow(qwery, user.Login, hashPassword(user.Paswd)).Scan(&id)
	if err != nil {
		return 0, err
	}
	return id, nil
}
