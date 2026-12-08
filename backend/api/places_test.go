package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const validPin = `{"title":"Парк","date":"2024-05-10","description":"Гуляли","tags":["лето"],"coordinates":[55.75,37.62]}`

func TestSendError(t *testing.T) {
	rec := httptest.NewRecorder()
	SendError(rec, "что-то не так", http.StatusBadRequest)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("код %d, ожидали 400", rec.Code)
	}
	if !strings.Contains(rec.Header().Get("Content-Type"), "application/json") {
		t.Errorf("неверный Content-Type: %q", rec.Header().Get("Content-Type"))
	}

	var body map[string]string
	err := json.NewDecoder(rec.Body).Decode(&body)
	if err != nil {
		t.Fatal(err)
	}
	if body["error"] != "что-то не так" {
		t.Errorf("текст ошибки %q", body["error"])
	}
}

func TestReadPinValid(t *testing.T) {
	req := httptest.NewRequest("POST", "/api/pins", strings.NewReader(validPin))
	rec := httptest.NewRecorder()

	pin, ok := readPin(rec, req)
	if !ok {
		t.Fatalf("ожидали успех, код %d", rec.Code)
	}
	if pin.Title != "Парк" {
		t.Errorf("название %q", pin.Title)
	}
	if len(pin.Coordinates) != 2 {
		t.Errorf("координат %d, ожидали 2", len(pin.Coordinates))
	}
}

func TestReadPinInvalid(t *testing.T) {
	bodies := map[string]string{
		"битый json":           `{`,
		"пустое название":      `{"title":"","coordinates":[1,2]}`,
		"название из пробелов": `{"title":"   ","coordinates":[1,2]}`,
		"длинное название":     `{"title":"` + strings.Repeat("а", 101) + `","coordinates":[1,2]}`,
		"длинное описание":     `{"title":"Парк","description":"` + strings.Repeat("a", 501) + `","coordinates":[1,2]}`,
		"нет координат":        `{"title":"Парк"}`,
		"одна координата":      `{"title":"Парк","coordinates":[1]}`,
		"три координаты":       `{"title":"Парк","coordinates":[1,2,3]}`,
	}

	for name, body := range bodies {
		t.Run(name, func(t *testing.T) {
			req := httptest.NewRequest("POST", "/api/pins", strings.NewReader(body))
			rec := httptest.NewRecorder()

			_, ok := readPin(rec, req)
			if ok {
				t.Error("ожидали отказ")
			}
			if rec.Code != http.StatusBadRequest {
				t.Errorf("код %d, ожидали 400", rec.Code)
			}
		})
	}
}

func TestAddPinBadBody(t *testing.T) {
	req := httptest.NewRequest("POST", "/api/pins", strings.NewReader(`{"title":""}`))
	rec := httptest.NewRecorder()
	addPinHandler(rec, req, 1)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("код %d, ожидали 400", rec.Code)
	}
}

func TestUpdatePinBadID(t *testing.T) {
	req := httptest.NewRequest("PUT", "/api/pins/abc", strings.NewReader(validPin))
	req.SetPathValue("id", "abc")
	rec := httptest.NewRecorder()
	updatePinHandler(rec, req, 1)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("код %d, ожидали 400", rec.Code)
	}
}

func TestUpdatePinBadBody(t *testing.T) {
	req := httptest.NewRequest("PUT", "/api/pins/5", strings.NewReader(`{}`))
	req.SetPathValue("id", "5")
	rec := httptest.NewRecorder()
	updatePinHandler(rec, req, 1)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("код %d, ожидали 400", rec.Code)
	}
}

func TestDeletePinBadID(t *testing.T) {
	req := httptest.NewRequest("DELETE", "/api/pins/abc", nil)
	req.SetPathValue("id", "abc")
	rec := httptest.NewRecorder()
	deletePinHandler(rec, req, 1)

	if rec.Code != http.StatusBadRequest {
		t.Errorf("код %d, ожидали 400", rec.Code)
	}
}
