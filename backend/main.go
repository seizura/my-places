package main

import (
	"log"
	"net/http"
	"os"

	"my_places/backend/api"
	"my_places/backend/db"
)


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

	port := os.Getenv("PORT")
    if port == "" {
        port = "10000" // значение по умолчанию для Render
    }

	llog.Printf("Сервер запущен на http://0.0.0.0:%s", port)
	
    err := http.ListenAndServe("0.0.0.0:"+port, nil)
    if err != nil {
        log.Fatal(err)
    }
}
