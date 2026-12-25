package api

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"sync"

	"my_places/backend/db"
)

var (
	sessions = make(map[string]int64)
	mu       sync.Mutex
)

type authHandler func(w http.ResponseWriter, r *http.Request, userID int64)

func Init(s Store) {
	store = s

	http.HandleFunc("POST /api/register", registerHandler)
	http.HandleFunc("POST /api/login", loginHandler)

	http.HandleFunc("GET /api/pins", auth(getPinsHandler))
	http.HandleFunc("POST /api/pins", auth(addPinHandler))
	http.HandleFunc("PUT /api/pins/{id}", auth(updatePinHandler))
	http.HandleFunc("DELETE /api/pins/{id}", auth(deletePinHandler))

	http.HandleFunc("POST /api/pins/{id}/photo", auth(uploadPhotoHandler))
	http.HandleFunc("DELETE /api/pins/{id}/photo", auth(deletePhotoHandler))
	// <img> не умеет слать Authorization, поэтому доступ по подписанной ссылке
	http.HandleFunc("GET /uploads/{name}", servePhotoHandler)
}

func newToken() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func auth(next authHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")

		mu.Lock()
		userID, ok := sessions[token]
		mu.Unlock()

		if !ok {
			SendError(w, "Требуется авторизация", http.StatusUnauthorized)
			return
		}
		next(w, r, userID)
	}
}

func readUser(w http.ResponseWriter, r *http.Request) (*db.Users, bool) {
	user := &db.Users{}
	err := json.NewDecoder(r.Body).Decode(user)
	if err != nil {
		SendError(w, "Неверный формат запроса", http.StatusBadRequest)
		return nil, false
	}

	user.Login = strings.TrimSpace(user.Login)
	if user.Login == "" || len(user.Login) > 20 {
		SendError(w, "Логин должен быть от 1 до 20 символов", http.StatusBadRequest)
		return nil, false
	}
	if user.Paswd == "" {
		SendError(w, "Пароль не может быть пустым", http.StatusBadRequest)
		return nil, false
	}
	return user, true
}

func startSession(w http.ResponseWriter, userID int64) {
	token := newToken()

	mu.Lock()
	sessions[token] = userID
	mu.Unlock()

	SendJSON(w, map[string]any{"id": userID, "token": token}, http.StatusOK)
}

func registerHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := readUser(w, r)
	if !ok {
		return
	}

	id, err := store.AddUser(user)
	if errors.Is(err, db.ErrLoginTaken) {
		SendError(w, err.Error(), http.StatusConflict)
		return
	}
	if err != nil {
		SendError(w, "Ошибка базы данных", http.StatusInternalServerError)
		return
	}

	startSession(w, id)
}

func loginHandler(w http.ResponseWriter, r *http.Request) {
	user, ok := readUser(w, r)
	if !ok {
		return
	}

	id, err := store.CheckUser(user)
	if errors.Is(err, db.ErrNotFound) {
		SendError(w, "Неверный логин или пароль", http.StatusUnauthorized)
		return
	}
	if err != nil {
		SendError(w, "Ошибка базы данных", http.StatusInternalServerError)
		return
	}

	startSession(w, id)
}
