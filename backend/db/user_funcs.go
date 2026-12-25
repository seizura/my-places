package db

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"

	"gorm.io/gorm"
)

type Users struct {
	ID    int64  `json:"id"`
	Login string `json:"login"`
	Paswd string `json:"password"`
}

func hashPassword(password string) string {
	sum := sha256.Sum256([]byte(password))
	return hex.EncodeToString(sum[:])
}

func (s *Storage) AddUser(user *Users) (int64, error) {
	row := userRow{Login: user.Login, Password: hashPassword(user.Paswd)}

	err := s.db.Create(&row).Error
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		return 0, ErrLoginTaken
	}
	if err != nil {
		return 0, err
	}
	return row.ID, nil
}

func (s *Storage) CheckUser(user *Users) (int64, error) {
	var row userRow

	err := s.db.Where("login = ? and password = ?", user.Login, hashPassword(user.Paswd)).First(&row).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return 0, ErrNotFound
	}
	if err != nil {
		return 0, err
	}
	return row.ID, nil
}
