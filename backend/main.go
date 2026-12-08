package main

import (
	"log"
	"net/http"
	"os"

	"my_places/backend/api"
	"my_places/backend/db"
)

const port = "1337"

func main() {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("не задана переменная DATABASE_URL")
	}

	err := db.Init(dsn)
	if err != nil {
		log.Fatal(err)
	}

	api.Init()

	log.Printf("Сервер запущен на: http://localhost:%s/\n", port)

	err = http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Fatal(err)
	}
}
