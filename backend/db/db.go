package db

import (
	"database/sql"

	_ "github.com/lib/pq"
)

var db *sql.DB

const (
	schemaName = `create schema if not exists "my-places-schema";`

	schemaUsers = `
	create table if not exists "my-places-schema".users (
		id serial primary key,
		login character varying(20) not null unique,
		password character varying(64) not null
	);`

	schemaPins = `
	create table if not exists "my-places-schema".pins (
		id serial primary key,
		user_id integer not null references "my-places-schema".users(id) on delete cascade,
		title character varying(100) not null,
		date timestamp without time zone default now() not null,
		description character varying(500),
		tags character varying[],
		coordinates double precision[] not null,
		photo character varying
	);`
)

func Init(dsn string) error {
	var err error
	db, err = sql.Open("postgres", dsn)
	if err != nil {
		return err
	}

	err = db.Ping()
	if err != nil {
		return err
	}

	for _, q := range []string{schemaName, schemaUsers, schemaPins} {
		_, err = db.Exec(q)
		if err != nil {
			return err
		}
	}
	return nil
}
