package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestStaticHandler(t *testing.T) {
	dir := t.TempDir()

	err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("INDEX"), 0644)
	if err != nil {
		t.Fatal(err)
	}
	err = os.WriteFile(filepath.Join(dir, "app.js"), []byte("console.log(1)"), 0644)
	if err != nil {
		t.Fatal(err)
	}

	handler := staticHandler(dir)

	tests := []struct {
		name string
		path string
		code int
		body string
	}{
		{"главная", "/", http.StatusOK, "INDEX"},
		{"файл", "/app.js", http.StatusOK, "console.log(1)"},
		{"маршрут фронта", "/some/page", http.StatusOK, "INDEX"},
		{"неизвестный api", "/api/unknown", http.StatusNotFound, ""},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest("GET", tt.path, nil)
			rec := httptest.NewRecorder()
			handler.ServeHTTP(rec, req)

			if rec.Code != tt.code {
				t.Errorf("код %d, ожидали %d", rec.Code, tt.code)
			}
			if tt.body != "" && rec.Body.String() != tt.body {
				t.Errorf("тело %q, ожидали %q", rec.Body.String(), tt.body)
			}
		})
	}
}
