package api

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestSavePhotoRejectsNotImage(t *testing.T) {
	uploadDir = t.TempDir()

	for _, body := range []string{"", "<html></html>", "<svg xmlns=\"http://www.w3.org/2000/svg\"/>"} {
		if _, err := savePhoto(strings.NewReader(body)); err != errNotImage {
			t.Errorf("%q: ошибка %v", body, err)
		}
	}
}

func TestServePhotoNeedsValidSignature(t *testing.T) {
	uploadDir = t.TempDir()
	png := []byte("\x89PNG\r\n\x1a\n0000")

	name, err := savePhoto(bytes.NewReader(png))
	if err != nil {
		t.Fatal(err)
	}
	if _, err = os.Stat(filepath.Join(uploadDir, name)); err != nil {
		t.Fatal(err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /uploads/{name}", servePhotoHandler)
	good := photoURL(name)
	expired := "/uploads/" + name + "?expires=1&sig=" + sign(name, "1")

	tests := map[string]int{
		good:               http.StatusOK,
		good + "0":         http.StatusNotFound,
		"/uploads/" + name: http.StatusNotFound,
		expired:            http.StatusNotFound,
	}
	for url, code := range tests {
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, httptest.NewRequest("GET", url, nil))
		if rec.Code != code {
			t.Errorf("%s: код %d, ожидали %d", url, rec.Code, code)
		}
	}
}
