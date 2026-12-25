package api

import "my_places/backend/db"

type Store interface {
	AddUser(user *db.Users) (int64, error)
	CheckUser(user *db.Users) (int64, error)
	SelectPinsByUserId(userID int64) ([]*db.Pins, error)
	AddMark(pin *db.Pins) (int64, error)
	UpdateMark(pin *db.Pins) error
	DeleteMark(id int64, userID int64) (string, error)
	SetPhoto(id int64, userID int64, name string) (string, error)
}

var store Store
