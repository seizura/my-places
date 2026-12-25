import { useCallback, useEffect, useMemo, useState } from 'react'
import { Map, Placemark, YMaps } from '@pbe/react-yandex-maps'
import BinIcon from './assets/icons/deleteIcon.svg?react'
import ImageIcon from './assets/icons/imageIcon.svg?react'
import MapIcon from './assets/icons/mapIcon.svg?react'
import PlusIcon from './assets/icons/plusIcon.svg?react'
import SearchIcon from './assets/icons/searchIcon.svg?react'
import CalendarIcon from './assets/icons/calendarIcon.svg?react'
import './App.css'
import type { Pin } from './types.ts'
import {
  ApiError,
  createPin,
  deletePhoto,
  deletePin,
  getPins,
  getToken,
  loginUser,
  registerUser,
  setToken,
  updatePin,
  uploadPhoto,
} from './api.ts'

const MIN_YEAR = 2019
const MAX_YEAR = Math.max(2026, new Date().getFullYear())

function EditPinModal({
  pin,
  onSave,
  onClose,
}: {
  pin: Pin
  onSave: (pin: Pin, photoFile: File | null) => void
  onClose: () => void
}) {
  const [title, setTitle] = useState(pin.title)
  const [date, setDate] = useState(pin.date.slice(0, 10))
  const [description, setDescription] = useState(pin.description)
  const [tags, setTags] = useState(pin.tags.join(', '))
  const [photo, setPhoto] = useState(pin.photo ?? '')
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  // освобождаем память от временной ссылки предпросмотра
  useEffect(() => {
    if (!photo.startsWith('blob:')) {
      return
    }
    return () => URL.revokeObjectURL(photo)
  }, [photo])

  const handlePhotoChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      window.alert('Можно загрузить только JPEG, PNG, GIF или WebP')
      return
    }

    // небольшой запас на служебные данные запроса
    if (file.size > 10 * 1024 * 1024 - 10 * 1024) {
      window.alert('Фотография должна быть меньше 10 МБ')
      return
    }

    setPhotoFile(file)
    setPhoto(URL.createObjectURL(file))
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    onSave({
      ...pin,
      title: title.trim() || 'Новое место',
      date: date || new Date().toISOString().slice(0, 10),
      description: description.trim(),
      tags: tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      photo: photo ? pin.photo : undefined,
    }, photoFile)
  }

  return (
    <div
      className="modal"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="modal__content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-pin-title"
      >

        <form className="modal__form" onSubmit={handleSubmit}>
          <label className="modal__field">
            <span>Название</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Название"
              autoFocus
            />
          </label>

          <label className="modal__field">
            <span>Дата</span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>

          <label className="modal__field">
            <span>Описание</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Расскажи, что здесь произошло..."
              rows={5}
            />
          </label>

          <div className="modal__field">
            <span>Фотография</span>

            {photo && (
              <img
                src={photo}
                alt="Предпросмотр фотографии"
                style={{
                  width: '100%',
                  maxHeight: '220px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  marginBottom: '10px',
                }}
              />
            )}

            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={handlePhotoChange}
            />

            {photo && (
              <button
                type="button"
                onClick={() => {
                  setPhoto('')
                  setPhotoFile(null)
                }}
                style={{
                  marginTop: '8px',
                  cursor: 'pointer',
                }}
              >
                Удалить фотографию
              </button>
            )}
          </div>

          <label className="modal__field">
            <span>Теги</span>
            <input
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="путешествие, друзья, лето"
            />
            <small>Разделяй теги запятыми</small>
          </label>

          <div className="modal__actions">
            <button className="modal__cancel" type="button" onClick={onClose}>
              Отмена
            </button>

            <button className="modal__save" type="submit">
              Сохранить
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Что-то пошло не так'
}

function MainPage({ onLogout }: { onLogout: () => void }) {
  const [pins, setPins] = useState<Pin[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editingPin, setEditingPin] = useState<Pin | null>(null)
  const [isAddingPin, setIsAddingPin] = useState(false)
  const [search, setSearch] = useState('')
  const [minYear, setMinYear] = useState(MIN_YEAR)
  const [maxYear, setMaxYear] = useState(MAX_YEAR)

  useEffect(() => {
    getPins()
      .then(setPins)
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) {
          onLogout()
        } else {
          window.alert(errorText(error))
        }
      })
  }, [onLogout])

  const selectedPin =
    pins.find((pin) => pin.id === selectedId) ?? null

  const filteredPins = useMemo(() => {
    const query = search.trim().toLowerCase()

    return pins.filter((pin) => {
      const year = Number(pin.date.slice(0, 4))

      return (
        year >= minYear &&
        year <= maxYear &&
        (!query || pin.title.toLowerCase().includes(query))
      )
    })
  }, [pins, search, minYear, maxYear])

  const handleMapClick = (event: any) => {
    if (!isAddingPin) {
      return
    }

    const coords = event.get('coords') as [number, number]

    const newPin: Pin = {
      id: 0,
      title: '',
      date: new Date().toISOString().slice(0, 10),
      description: '',
      tags: [],
      coordinates: coords,
    }

    setIsAddingPin(false)
    setEditingPin(newPin)
  }

  const handleApiError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) {
      onLogout()
      return
    }
    window.alert(errorText(error))
  }

  const handleSavePin = async (updatedPin: Pin, photoFile: File | null) => {
    const previousPhoto = pins.find((pin) => pin.id === updatedPin.id)?.photo

    let saved: Pin
    try {
      saved =
        updatedPin.id === 0
          ? await createPin(updatedPin)
          : await updatePin(updatedPin)
    } catch (error) {
      handleApiError(error)
      return
    }

    // пин уже сохранён: если с фото что-то пойдёт не так, оставляем старое
    let photo = previousPhoto
    try {
      if (photoFile) {
        photo = (await uploadPhoto(saved.id, photoFile)).photo
      } else if (previousPhoto && !updatedPin.photo) {
        await deletePhoto(saved.id)
        photo = undefined
      }
    } catch (error) {
      handleApiError(error)
    }

    const result = { ...saved, photo }
    setPins((prev) =>
      prev.some((pin) => pin.id === result.id)
        ? prev.map((pin) => (pin.id === result.id ? result : pin))
        : [...prev, result],
    )
    setSelectedId(result.id)
    setEditingPin(null)
  }

  const handleDeleteSelected = async () => {
    if (!selectedPin) {
      return
    }

    const confirmed = window.confirm(
      `Удалить воспоминание «${selectedPin.title}»?`,
    )

    if (!confirmed) {
      return
    }

    try {
      await deletePin(selectedPin.id)
      setPins((prev) => prev.filter((pin) => pin.id !== selectedPin.id))
      setSelectedId(null)
      setEditingPin(null)
    } catch (error) {
      handleApiError(error)
    }
  }

  const handleEditSelected = () => {
    if (selectedPin) {
      setEditingPin(selectedPin)
    }
  }

  const handleMinYearChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const value = Number(event.target.value)
    setMinYear(Math.min(value, maxYear))
  }

  const handleMaxYearChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const value = Number(event.target.value)
    setMaxYear(Math.max(value, minYear))
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <MapIcon className="brand__icon" />
          <h1 className="brand__title">Мои воспоминания</h1>
        </div>

        <div className="actions">
          <label className="search">
            <SearchIcon className="search__icon" />
            <input
              className="search__field"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск"
              aria-label="Поиск воспоминаний"
            />
          </label>

          <button
            className="actions__add-pin"
            type="button"
            onClick={() => setIsAddingPin((prev) => !prev)}
            aria-pressed={isAddingPin}
            style={
              isAddingPin
                ? {
                    outline: '2px solid var(--color-accent)',
                    outlineOffset: '2px',
                  }
                : undefined
            }
          >
            <PlusIcon className="actions__add-icon" aria-hidden="true" />
            {isAddingPin ? 'Выберите место' : 'Добавить пин'}
          </button>

          <button
            className="actions__logout"
            type="button"
            onClick={onLogout}
          >
            Выйти
          </button>
        </div>
      </header>

      <hr />

      <div className="toolbar">
        <CalendarIcon className="toolbar__icon" aria-hidden="true" />
        <span className="toolbar__label">Годы:</span>

        <div className="years">
          <span className="years__value">{minYear}</span>

          <div className="years__range">
            <div className="years__track">
              <div
                className="years__fill"
                style={{
                  left: `${((minYear - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100}%`,
                  right: `${((MAX_YEAR - maxYear) / (MAX_YEAR - MIN_YEAR)) * 100}%`,
                }}
              />
            </div>

            <input
              className="years__input"
              type="range"
              min={MIN_YEAR}
              max={MAX_YEAR}
              value={minYear}
              onChange={handleMinYearChange}
              aria-label="Минимальный год"
            />

            <input
              className="years__input"
              type="range"
              min={MIN_YEAR}
              max={MAX_YEAR}
              value={maxYear}
              onChange={handleMaxYearChange}
              aria-label="Максимальный год"
            />
          </div>

          <span className="years__value">{maxYear}</span>
        </div>
      </div>

      <hr />

      <div className="main">
        <div className="map">
          <YMaps>
            <Map
              defaultState={{
                center: [58.5, 48],
                zoom: 5,
              }}
              width="100%"
              height="100%"
              onClick={handleMapClick}
            >
              {filteredPins.map((pin) => (
                <Placemark
                  key={pin.id}
                  geometry={pin.coordinates}
                  options={{
                    preset: 'islands#dotIcon',
                    iconColor:
                      pin.id === selectedId ? '#222222' : '#EE82EE',
                  }}
                  properties={{
                    hintContent: pin.title,
                    balloonContent: pin.description,
                  }}
                  onClick={() => setSelectedId(pin.id)}
                />
              ))}
            </Map>
          </YMaps>
        </div>

        <aside className="sidebar">
          {selectedPin ? (
            <>
              <div className="sidebar__photo">
                {selectedPin.photo ? (
                  <img
                    src={selectedPin.photo}
                    alt={selectedPin.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 'inherit',
                    }}
                  />
                ) : (
                  <ImageIcon className="sidebar__photo-icon" />
                )}
              </div>

              <h2 className="sidebar__title">{selectedPin.title}</h2>

              <div className="sidebar__date">
                {new Date(
                  `${selectedPin.date}T00:00:00`,
                ).toLocaleDateString('ru-RU')}
              </div>

              <p className="sidebar__description">
                {selectedPin.description}
              </p>

              {selectedPin.tags.length > 0 && (
                <ul className="tags">
                  {selectedPin.tags.map((tag) => (
                    <li className="tags__item" key={tag}>
                      #{tag}
                    </li>
                  ))}
                </ul>
              )}

              <div
                className="sidebar__actions"
                style={{ marginTop: 'auto' }}
              >
                <button
                  className="sidebar__edit"
                  type="button"
                  onClick={handleEditSelected}
                >
                  Изменить
                </button>

                <button
                  className="sidebar__delete"
                  type="button"
                  onClick={handleDeleteSelected}
                  aria-label="Удалить воспоминание"
                >
                  <BinIcon
                    className="sidebar__delete-icon"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </>
          ) : (
            <div className="sidebar__empty">
              Выберите пин на карте
            </div>
          )}
        </aside>
      </div>

      {editingPin && (
        <EditPinModal
          pin={editingPin}
          onSave={handleSavePin}
          onClose={() => setEditingPin(null)}
        />
      )}
    </div>
  )
}

function AuthForm({ onAuth }: { onAuth: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result =
        mode === 'login'
          ? await loginUser(login.trim(), password)
          : await registerUser(login.trim(), password)

      setToken(result.token)
      onAuth()
    } catch (err) {
      setError(errorText(err))
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <form className="auth__form" onSubmit={handleSubmit}>
        <div className="brand">
          <MapIcon className="brand__icon" />
          <h1 className="auth__title">Мои воспоминания</h1>
        </div>

        <input
          className="auth__input"
          value={login}
          onChange={(event) => setLogin(event.target.value)}
          placeholder="Логин"
          maxLength={20}
          autoFocus
          required
        />

        <input
          className="auth__input"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Пароль"
          required
        />

        {error && <div className="auth__error">{error}</div>}

        <button className="auth__submit" type="submit" disabled={loading}>
          {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
        </button>

        <button
          className="auth__switch"
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login')
            setError('')
          }}
        >
          {mode === 'login'
            ? 'Нет аккаунта? Зарегистрироваться'
            : 'Уже есть аккаунт? Войти'}
        </button>
      </form>
    </div>
  )
}

export default function App() {
  const [authorized, setAuthorized] = useState(() => getToken() !== null)

  const handleLogout = useCallback(() => {
    setToken(null)
    setAuthorized(false)
  }, [])

  if (!authorized) {
    return <AuthForm onAuth={() => setAuthorized(true)} />
  }

  return <MainPage onLogout={handleLogout} />
}
