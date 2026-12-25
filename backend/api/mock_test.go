package api

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"my_places/backend/db"
)

type mockStore struct {
	id     int64
	pins   []*db.Pins
	err    error
	userID int64
}

func (m *mockStore) AddUser(user *db.Users) (int64, error) {
	return m.id, m.err
}

func (m *mockStore) CheckUser(user *db.Users) (int64, error) {
	return m.id, m.err
}

func (m *mockStore) SelectPinsByUserId(userID int64) ([]*db.Pins, error) {
	m.userID = userID
	return m.pins, m.err
}

func (m *mockStore) AddMark(pin *db.Pins) (int64, error) {
	m.userID = pin.UserID
	return m.id, m.err
}

func (m *mockStore) UpdateMark(pin *db.Pins) error {
	m.userID = pin.UserID
	return m.err
}

func (m *mockStore) DeleteMark(id int64, userID int64) (string, error) {
	m.userID = userID
	return "", m.err
}

func (m *mockStore) SetPhoto(id int64, userID int64, name string) (string, error) {
	m.userID = userID
	return "", m.err
}

func TestAuthHandlersWithMock(t *testing.T) {
	body := `{"login":"user","password":"123"}`
	tests := []struct {
		name    string
		handler http.HandlerFunc
		err     error
		code    int
	}{
		{"регистрация", registerHandler, nil, http.StatusOK},
		{"логин занят", registerHandler, db.ErrLoginTaken, http.StatusConflict},
		{"вход", loginHandler, nil, http.StatusOK},
		{"неверный пароль", loginHandler, db.ErrNotFound, http.StatusUnauthorized},
		{"база сломалась", loginHandler, errors.New("fail"), http.StatusInternalServerError},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			store = &mockStore{id: 1, err: tt.err}
			req := httptest.NewRequest("POST", "/", strings.NewReader(body))
			rec := httptest.NewRecorder()
			tt.handler(rec, req)

			if rec.Code != tt.code {
				t.Errorf("код %d, ожидали %d", rec.Code, tt.code)
			}
		})
	}
}

func TestGetPinsWithMock(t *testing.T) {
	mock := &mockStore{pins: []*db.Pins{{ID: 1, Title: "Парк"}}}
	store = mock

	rec := httptest.NewRecorder()
	getPinsHandler(rec, httptest.NewRequest("GET", "/api/pins", nil), 42)

	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "Парк") {
		t.Errorf("код %d, тело %q", rec.Code, rec.Body.String())
	}
	if mock.userID != 42 {
		t.Errorf("userID %d, ожидали 42", mock.userID)
	}
}

func TestAddPinWithMock(t *testing.T) {
	mock := &mockStore{id: 7}
	store = mock

	rec := httptest.NewRecorder()
	addPinHandler(rec, httptest.NewRequest("POST", "/api/pins", strings.NewReader(validPin)), 42)

	if rec.Code != http.StatusCreated || !strings.Contains(rec.Body.String(), `"id":7`) {
		t.Errorf("код %d, тело %q", rec.Code, rec.Body.String())
	}
	if mock.userID != 42 {
		t.Errorf("userID %d, ожидали 42", mock.userID)
	}
}

func TestDeleteForeignPinWithMock(t *testing.T) {
	store = &mockStore{err: db.ErrNotFound}

	req := httptest.NewRequest("DELETE", "/api/pins/5", nil)
	req.SetPathValue("id", "5")
	rec := httptest.NewRecorder()
	deletePinHandler(rec, req, 42)

	if rec.Code != http.StatusNotFound {
		t.Errorf("код %d, ожидали 404", rec.Code)
	}
}
