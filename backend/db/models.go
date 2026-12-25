package db

import (
	"time"

	"github.com/lib/pq"
)

type userRow struct {
	ID       int64  `gorm:"primaryKey"`
	Login    string `gorm:"type:varchar(20);not null;uniqueIndex:idx_users_login"`
	Password string `gorm:"type:varchar(64);not null"`
}

func (userRow) TableName() string {
	return "my-places-schema.users"
}

type pinRow struct {
	ID          int64           `gorm:"primaryKey"`
	UserID      int64           `gorm:"not null;index"`
	User        userRow         `gorm:"constraint:OnDelete:CASCADE"`
	Title       string          `gorm:"type:varchar(100);not null"`
	Date        time.Time       `gorm:"type:timestamp;not null;default:now()"`
	Description string          `gorm:"type:varchar(500)"`
	Tags        pq.StringArray  `gorm:"type:varchar[]"`
	Coordinates pq.Float64Array `gorm:"type:double precision[];not null"`
	Photo       string          `gorm:"type:varchar"`
}

func (pinRow) TableName() string {
	return "my-places-schema.pins"
}
