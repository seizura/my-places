package db

import "testing"

func TestHashPassword(t *testing.T) {
	got := hashPassword("abc")
	want := "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"

	if got != want {
		t.Errorf("хеш %q, ожидали %q", got, want)
	}
}

func TestHashPasswordProperties(t *testing.T) {
	if hashPassword("123") != hashPassword("123") {
		t.Error("один и тот же пароль дал разные хеши")
	}
	if hashPassword("123") == hashPassword("1234") {
		t.Error("разные пароли дали одинаковый хеш")
	}
	if len(hashPassword("123")) != 64 {
		t.Error("хеш должен быть длиной 64 символа")
	}
}
