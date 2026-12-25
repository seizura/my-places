package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"my_places/backend/db"
)

func SendError(w http.ResponseWriter, msg string, code int) {
	SendJSON(w, map[string]string{"error": msg}, code)
}

func SendJSON(w http.ResponseWriter, data any, code int) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(data)
}

func readPin(w http.ResponseWriter, r *http.Request) (*db.Pins, bool) {
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)

	pin := &db.Pins{}
	err := json.NewDecoder(r.Body).Decode(pin)
	if err != nil {
		SendError(w, "Неверный формат запроса", http.StatusBadRequest)
		return nil, false
	}

	pin.Title = strings.TrimSpace(pin.Title)
	if pin.Title == "" || len(pin.Title) > 100 {
		SendError(w, "Название должно быть от 1 до 100 символов", http.StatusBadRequest)
		return nil, false
	}
	if len(pin.Description) > 500 {
		SendError(w, "Описание не длиннее 500 символов", http.StatusBadRequest)
		return nil, false
	}
	if len(pin.Coordinates) != 2 {
		SendError(w, "Нужны две координаты", http.StatusBadRequest)
		return nil, false
	}
	return pin, true
}

func getPinsHandler(w http.ResponseWriter, r *http.Request, userID int64) {
	pins, err := db.SelectPinsByUserId(userID)
	if err != nil {
		SendError(w, "Ошибка базы данных", http.StatusInternalServerError)
		return
	}
	for _, pin := range pins {
		pin.Photo = photoURL(pin.Photo)
	}
	SendJSON(w, pins, http.StatusOK)
}

func addPinHandler(w http.ResponseWriter, r *http.Request, userID int64) {
	pin, ok := readPin(w, r)
	if !ok {
		return
	}
	pin.UserID = userID
	pin.Photo = "" // фото загружается отдельным запросом

	id, err := db.AddMark(pin)
	if err != nil {
		SendError(w, "Не удалось сохранить пин", http.StatusInternalServerError)
		return
	}

	pin.ID = id
	SendJSON(w, pin, http.StatusCreated)
}

func updatePinHandler(w http.ResponseWriter, r *http.Request, userID int64) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		SendError(w, "Неверный id", http.StatusBadRequest)
		return
	}

	pin, ok := readPin(w, r)
	if !ok {
		return
	}
	pin.ID = id
	pin.UserID = userID
	pin.Photo = ""

	err = db.UpdateMark(pin)
	if errors.Is(err, sql.ErrNoRows) {
		SendError(w, "Пин не найден", http.StatusNotFound)
		return
	}
	if err != nil {
		SendError(w, "Не удалось обновить пин", http.StatusInternalServerError)
		return
	}
	SendJSON(w, pin, http.StatusOK)
}

func deletePinHandler(w http.ResponseWriter, r *http.Request, userID int64) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		SendError(w, "Неверный id", http.StatusBadRequest)
		return
	}

	photo, err := db.DeleteMark(id, userID)
	if errors.Is(err, sql.ErrNoRows) {
		SendError(w, "Пин не найден", http.StatusNotFound)
		return
	}
	if err != nil {
		SendError(w, "Не удалось удалить пин", http.StatusInternalServerError)
		return
	}
	removePhoto(photo)
	w.WriteHeader(http.StatusNoContent)
}
