package db

import (
	"errors"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var (
	ErrLoginTaken = errors.New("логин уже занят")
	ErrNotFound   = errors.New("запись не найдена")
)

type Storage struct {
	db *gorm.DB
}

func Init(dsn string) (*Storage, error) {
	conn, err := gorm.Open(postgres.Open(dsn), &gorm.Config{TranslateError: true})
	if err != nil {
		return nil, err
	}

	err = migrate(conn)
	if err != nil {
		return nil, err
	}
	return &Storage{db: conn}, nil
}

func migrate(conn *gorm.DB) error {
	err := conn.Exec(`create schema if not exists "my-places-schema"`).Error
	if err != nil {
		return err
	}

	if conn.Migrator().HasConstraint(&userRow{}, "users_login_key") {
		err = conn.Migrator().DropConstraint(&userRow{}, "users_login_key")
		if err != nil {
			return err
		}
	}

	if conn.Migrator().HasConstraint(&pinRow{}, "pins_user_id_fkey") {
		err = conn.Migrator().DropConstraint(&pinRow{}, "pins_user_id_fkey")
		if err != nil {
			return err
		}
	}

	return conn.AutoMigrate(&userRow{}, &pinRow{})
}
