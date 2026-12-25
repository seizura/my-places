package db

import (
	"errors"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const dateFormat = "2006-01-02"

type Pins struct {
	ID          int64     `json:"id"`
	UserID      int64     `json:"-"`
	Title       string    `json:"title"`
	Date        string    `json:"date"`
	Description string    `json:"description"`
	Tags        []string  `json:"tags"`
	Coordinates []float64 `json:"coordinates"`
	Photo       string    `json:"photo,omitempty"`
}

func toRow(pin *Pins) (pinRow, error) {
	date := time.Now()
	if pin.Date != "" {
		parsed, err := time.Parse(dateFormat, pin.Date)
		if err != nil {
			return pinRow{}, err
		}
		date = parsed
	}

	if pin.Tags == nil {
		pin.Tags = []string{}
	}

	return pinRow{
		ID:          pin.ID,
		UserID:      pin.UserID,
		Title:       pin.Title,
		Date:        date,
		Description: pin.Description,
		Tags:        pin.Tags,
		Coordinates: pin.Coordinates,
		Photo:       pin.Photo,
	}, nil
}

func (s *Storage) SelectPinsByUserId(userID int64) ([]*Pins, error) {
	var rows []pinRow

	err := s.db.Where("user_id = ?", userID).Order("date").Find(&rows).Error
	if err != nil {
		return nil, err
	}

	pins := make([]*Pins, 0, len(rows))
	for _, row := range rows {
		tags := []string(row.Tags)
		if tags == nil {
			tags = []string{}
		}

		pins = append(pins, &Pins{
			ID:          row.ID,
			UserID:      row.UserID,
			Title:       row.Title,
			Date:        row.Date.Format(dateFormat),
			Description: row.Description,
			Tags:        tags,
			Coordinates: row.Coordinates,
			Photo:       row.Photo,
		})
	}
	return pins, nil
}

func (s *Storage) AddMark(pin *Pins) (int64, error) {
	row, err := toRow(pin)
	if err != nil {
		return 0, err
	}
	row.ID = 0

	err = s.db.Omit("User", "Photo").Create(&row).Error
	if err != nil {
		return 0, err
	}
	return row.ID, nil
}

func (s *Storage) UpdateMark(pin *Pins) error {
	row, err := toRow(pin)
	if err != nil {
		return err
	}

	res := s.db.Model(&pinRow{}).
		Where("id = ? and user_id = ?", pin.ID, pin.UserID).
		Select("Title", "Date", "Description", "Tags", "Coordinates").
		Updates(&row)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Storage) SetPhoto(id int64, userID int64, name string) (string, error) {
	var old string

	err := s.db.Transaction(func(tx *gorm.DB) error {
		var row pinRow

		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ? and user_id = ?", id, userID).First(&row).Error
		if err != nil {
			return err
		}
		old = row.Photo

		return tx.Model(&row).Update("photo", name).Error
	})
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return "", ErrNotFound
	}
	return old, err
}

func (s *Storage) DeleteMark(id int64, userID int64) (string, error) {
	var rows []pinRow

	res := s.db.Clauses(clause.Returning{}).Where("id = ? and user_id = ?", id, userID).Delete(&rows)
	if res.Error != nil {
		return "", res.Error
	}
	if len(rows) == 0 {
		return "", ErrNotFound
	}
	return rows[0].Photo, nil
}
