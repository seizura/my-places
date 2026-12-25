package api

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"my_places/backend/db"
)

const (
	maxUploadSize = 10 << 20
	// ссылка на фото живёт от 12 до 24 часов
	linkWindow = 12 * time.Hour
)

var (
	uploadDir = "uploads"
	// ключ подписи ссылок, новый при каждом запуске (как и сессии)
	linkKey = randomKey()

	photoName = regexp.MustCompile(`^[0-9a-f]{32}\.(jpg|png|gif|webp)$`)

	photoTypes = map[string]string{
		"image/jpeg": ".jpg",
		"image/png":  ".png",
		"image/gif":  ".gif",
		"image/webp": ".webp",
	}
)

func randomKey() []byte {
	b := make([]byte, 32)
	rand.Read(b)
	return b
}

func InitPhotos(dir string) error {
	if dir != "" {
		uploadDir = dir
	}
	return os.MkdirAll(uploadDir, 0o750)
}

func sign(name, expires string) string {
	mac := hmac.New(sha256.New, linkKey)
	mac.Write([]byte(name + "|" + expires))
	return hex.EncodeToString(mac.Sum(nil))
}

// photoURL превращает значение из базы в то, что можно подставить в <img src>
func photoURL(stored string) string {
	// старые записи в base64 отдаём как есть
	if stored == "" || strings.HasPrefix(stored, "data:") {
		return stored
	}
	// срок округляем, чтобы ссылка не менялась при каждом запросе и работал кэш
	expires := strconv.FormatInt(time.Now().Truncate(linkWindow).Add(2*linkWindow).Unix(), 10)
	return "/uploads/" + stored + "?expires=" + expires + "&sig=" + sign(stored, expires)
}

func servePhotoHandler(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	expires := r.URL.Query().Get("expires")
	sig := r.URL.Query().Get("sig")

	until, err := strconv.ParseInt(expires, 10, 64)
	if !photoName.MatchString(name) || err != nil || time.Now().Unix() > until ||
		!hmac.Equal([]byte(sig), []byte(sign(name, expires))) {
		http.NotFound(w, r)
		return
	}

	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "private, max-age=3600")
	http.ServeFile(w, r, filepath.Join(uploadDir, name))
}

// savePhoto проверяет тип по содержимому и пишет файл под случайным именем
func savePhoto(file io.ReadSeeker) (string, error) {
	head := make([]byte, 512)
	n, err := io.ReadFull(file, head)
	if err != nil && !errors.Is(err, io.ErrUnexpectedEOF) && !errors.Is(err, io.EOF) {
		return "", err
	}
	ext, ok := photoTypes[http.DetectContentType(head[:n])]
	if !ok {
		return "", errNotImage
	}
	if _, err = file.Seek(0, io.SeekStart); err != nil {
		return "", err
	}

	name := newToken() + ext
	path := filepath.Join(uploadDir, name)
	dst, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o640)
	if err != nil {
		return "", err
	}
	_, err = io.Copy(dst, file)
	if err = errors.Join(err, dst.Close()); err != nil {
		os.Remove(path)
		return "", err
	}
	return name, nil
}

var errNotImage = errors.New("можно загрузить только JPEG, PNG, GIF или WebP")

func removePhoto(stored string) {
	if !photoName.MatchString(stored) {
		return // пусто или старая base64-запись: файла нет
	}
	err := os.Remove(filepath.Join(uploadDir, stored))
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Printf("не удалось удалить фото %s: %v", stored, err)
	}
}

func uploadPhotoHandler(w http.ResponseWriter, r *http.Request, userID int64) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		SendError(w, "Неверный id", http.StatusBadRequest)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxUploadSize)
	file, _, err := r.FormFile("photo")
	if err != nil {
		SendError(w, "Не удалось прочитать файл (не больше 10 МБ)", http.StatusBadRequest)
		return
	}
	defer file.Close()

	name, err := savePhoto(file)
	if errors.Is(err, errNotImage) {
		SendError(w, err.Error(), http.StatusUnsupportedMediaType)
		return
	}
	if err != nil {
		log.Printf("сохранение фото: %v", err)
		SendError(w, "Не удалось сохранить фото", http.StatusInternalServerError)
		return
	}

	old, err := db.SetPhoto(id, userID, name)
	if err != nil {
		removePhoto(name)
		sendPhotoDBError(w, err)
		return
	}
	removePhoto(old)
	SendJSON(w, map[string]string{"photo": photoURL(name)}, http.StatusOK)
}

func deletePhotoHandler(w http.ResponseWriter, r *http.Request, userID int64) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		SendError(w, "Неверный id", http.StatusBadRequest)
		return
	}

	old, err := db.SetPhoto(id, userID, "")
	if err != nil {
		sendPhotoDBError(w, err)
		return
	}
	removePhoto(old)
	w.WriteHeader(http.StatusNoContent)
}

func sendPhotoDBError(w http.ResponseWriter, err error) {
	if errors.Is(err, sql.ErrNoRows) {
		SendError(w, "Пин не найден", http.StatusNotFound)
		return
	}
	SendError(w, "Ошибка базы данных", http.StatusInternalServerError)
}
