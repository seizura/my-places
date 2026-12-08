package api

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestNewToken(t *testing.T) {
	a := newToken()
	b := newToken()

	if len(a) != 32 {
		t.Errorf("длина токена %d, ожидали 32", len(a))
	}
	if a == b {
		t.Error("два токена подряд совпали")
	}
}

func TestAuthWithoutToken(t *testing.T) {
	called := false
	handler := auth(func(w http.ResponseWriter, r *http.Request, userID int64) {
		called = true
	})

	req := httptest.NewRequest("GET", "/api/pins", nil)
	rec := httptest.NewRecorder()
	handler(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Errorf("код %d, ожидали 401", rec.Code)
	}
	if called {
		t.Error("обработчик не должен вызываться без токена")
	}
}

func TestAuthWithWrongToken(t *testing.T) {
	called := false
	handler := auth(func(w http.ResponseWriter, r *http.Request, userID int64) {
		called = true
	})

	req := httptest.NewRequest("GET", "/api/pins", nil)
	req.Header.Set("Authorization", "Bearer wrong-token")
	rec := httptest.NewRecorder()
	handler(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Errorf("код %d, ожидали 401", rec.Code)
	}
	if called {
		t.Error("обработчик не должен вызываться с чужим токеном")
	}
}

func TestAuthWithValidToken(t *testing.T) {
	mu.Lock()
	sessions["test-token"] = 42
	mu.Unlock()

	defer func() {
		mu.Lock()
		delete(sessions, "test-token")
		mu.Unlock()
	}()

	var got int64
	handler := auth(func(w http.ResponseWriter, r *http.Request, userID int64) {
		got = userID
		w.WriteHeader(http.StatusNoContent)
	})

	req := httptest.NewRequest("GET", "/api/pins", nil)
	req.Header.Set("Authorization", "Bearer test-token")
	rec := httptest.NewRecorder()
	handler(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Errorf("код %d, ожидали 204", rec.Code)
	}
	if got != 42 {
		t.Errorf("userID %d, ожидали 42", got)
	}
}

func TestReadUserTrimsLogin(t *testing.T) {
	req := httptest.NewRequest("POST", "/api/login", strings.NewReader(`{"login":"  user  ","password":"123"}`))
	rec := httptest.NewRecorder()

	user, ok := readUser(rec, req)
	if !ok {
		t.Fatalf("ожидали успех, код %d", rec.Code)
	}
	if user.Login != "user" {
		t.Errorf("логин %q, ожидали %q", user.Login, "user")
	}
}

func TestAuthHandlersBadRequest(t *testing.T) {
	handlers := map[string]http.HandlerFunc{
		"register": registerHandler,
		"login":    loginHandler,
	}

	bodies := map[string]string{
		"битый json":        `{`,
		"пустой логин":      `{"login":"","password":"123"}`,
		"логин из пробелов": `{"login":"   ","password":"123"}`,
		"длинный логин":     `{"login":"` + strings.Repeat("a", 21) + `","password":"123"}`,
		"пустой пароль":     `{"login":"user","password":""}`,
	}

	for hName, handler := range handlers {
		for name, body := range bodies {
			t.Run(hName+"/"+name, func(t *testing.T) {
				req := httptest.NewRequest("POST", "/api/"+hName, strings.NewReader(body))
				rec := httptest.NewRecorder()
				handler(rec, req)

				if rec.Code != http.StatusBadRequest {
					t.Errorf("код %d, ожидали 400", rec.Code)
				}
			})
		}
	}
}
