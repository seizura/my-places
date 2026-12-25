package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"my_places/backend/api"
	"my_places/backend/db"
)

func staticHandler(dir string) http.Handler {
	files := http.FileServer(http.Dir(dir))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/api/") {
			http.NotFound(w, r)
			return
		}

		path := filepath.Join(dir, filepath.Clean("/"+r.URL.Path))
		info, err := os.Stat(path)
		if err != nil || info.IsDir() {
			http.ServeFile(w, r, filepath.Join(dir, "index.html"))
			return
		}

		files.ServeHTTP(w, r)
	})
}

func main() {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("не задана переменная DATABASE_URL")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "1337"
	}

	storage, err := db.Init(dsn)
	if err != nil {
		log.Fatal(err)
	}

	if err = api.InitPhotos(os.Getenv("UPLOAD_DIR")); err != nil {
		log.Fatal(err)
	}

	api.Init(storage)

	_, err = os.Stat("static")
	if err == nil {
		http.Handle("/", staticHandler("static"))
	}

	log.Printf("Сервер запущен на порту %s\n", port)

	err = http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Fatal(err)
	}
}
