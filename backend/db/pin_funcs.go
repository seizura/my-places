package db

import (
	"database/sql"

	"github.com/lib/pq"
)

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

func SelectPinsByUserId(userID int64) ([]*Pins, error) {
	pins := make([]*Pins, 0)

	qwery := `select id, user_id, title, to_char(date, 'YYYY-MM-DD'), coalesce(description, ''), coalesce(tags, '{}'), coordinates, coalesce(photo, '')
	from "my-places-schema".pins where user_id = $1 order by date`
	rows, err := db.Query(qwery, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		pin := &Pins{}
		err = rows.Scan(
			&pin.ID,
			&pin.UserID,
			&pin.Title,
			&pin.Date,
			&pin.Description,
			pq.Array(&pin.Tags),
			pq.Array(&pin.Coordinates),
			&pin.Photo,
		)
		if err != nil {
			return nil, err
		}

		pins = append(pins, pin)
	}

	err = rows.Err()
	if err != nil {
		return nil, err
	}
	return pins, nil
}

func AddMark(marks *Pins) (int64, error) {
	var id int64

	if marks.Tags == nil {
		marks.Tags = []string{}
	}

	qwery := `insert into "my-places-schema".pins (user_id, title, date, description, tags, coordinates)
	values ($1, $2, coalesce(nullif($3, '')::timestamp, now()), $4, $5, $6)
	returning id`
	err := db.QueryRow(qwery, marks.UserID, marks.Title, marks.Date, marks.Description,
		pq.Array(marks.Tags), pq.Array(marks.Coordinates)).Scan(&id)
	if err != nil {
		return 0, err
	}

	return id, nil
}

func UpdateMark(marks *Pins) error {
	if marks.Tags == nil {
		marks.Tags = []string{}
	}

	qwery := `update "my-places-schema".pins
	set title = $1, date = coalesce(nullif($2, '')::timestamp, now()), description = $3, tags = $4, coordinates = $5
	where id = $6 and user_id = $7`
	res, err := db.Exec(qwery, marks.Title, marks.Date, marks.Description,
		pq.Array(marks.Tags), pq.Array(marks.Coordinates), marks.ID, marks.UserID)
	if err != nil {
		return err
	}

	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

// SetPhoto записывает имя файла (пустая строка убирает фото) и возвращает прежнее значение
func SetPhoto(id int64, userID int64, name string) (string, error) {
	var old string
	qwery := `update "my-places-schema".pins p set photo = nullif($1, '')
	from (select id, photo from "my-places-schema".pins where id = $2 and user_id = $3 for update) o
	where p.id = o.id
	returning coalesce(o.photo, '')`
	err := db.QueryRow(qwery, name, id, userID).Scan(&old)
	return old, err
}

// DeleteMark удаляет пин и возвращает его фото, чтобы удалить файл
func DeleteMark(id int64, userID int64) (string, error) {
	var photo string
	qwery := `delete from "my-places-schema".pins where id = $1 and user_id = $2 returning coalesce(photo, '')`
	err := db.QueryRow(qwery, id, userID).Scan(&photo)
	return photo, err
}
