import { useMemo, useState } from 'react'
import { Map, Placemark, YMaps } from '@pbe/react-yandex-maps'
import BinIcon from './assets/icons/deleteIcon.svg?react'
import ImageIcon from './assets/icons/imageIcon.svg?react'
import MapIcon from './assets/icons/mapIcon.svg?react'
import PlusIcon from './assets/icons/plusIcon.svg?react'
import SearchIcon from './assets/icons/searchIcon.svg?react'
import CalendarIcon from './assets/icons/calendarIcon.svg?react'
import './App.css'
import type { Pin } from '../../backend/src/types.ts'

const INITIAL_PINS: Pin[] = [
  {
    id: 1,
    title: 'Сыктывкар',
    date: '2019-06-15',
    description: 'Место, с которого началась история.',
    tags: ['дом', 'детство'],
    coordinates: [61.6688, 50.8356],
  },
  {
    id: 2,
    title: 'Санкт-Петербург',
    date: '2022-08-20',
    description: 'Незабываемая поездка в Санкт-Петербург.',
    tags: ['путешествие', 'город'],
    coordinates: [59.9343, 30.3351],
  },
  {
    id: 3,
    title: 'Казань',
    date: '2024-05-10',
    description: 'Тёплые воспоминания о поездке.',
    tags: ['путешествие'],
    coordinates: [55.7887, 49.1221],
  },
]

const MIN_YEAR = 2019
const MAX_YEAR = 2026

function EditPinModal({
  pin,
  onSave,
  onClose,
}: {
  pin: Pin
  onSave: (pin: Pin) => void
  onClose: () => void
}) {
  const [title, setTitle] = useState(pin.title)
  const [date, setDate] = useState(pin.date.slice(0, 10))
  const [description, setDescription] = useState(pin.description)
  const [tags, setTags] = useState(pin.tags.join(', '))
  const [photo, setPhoto] = useState(pin.photo ?? '')

  const handlePhotoChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result)
      }
    }

    reader.readAsDataURL(file)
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
      photo: photo || undefined,
    })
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
              accept="image/*"
              onChange={handlePhotoChange}
            />

            {photo && (
              <button
                type="button"
                onClick={() => setPhoto('')}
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

export default function App() {
  const [pins, setPins] = useState<Pin[]>(INITIAL_PINS)
  const [selectedId, setSelectedId] = useState<number | null>(
    INITIAL_PINS[0]?.id ?? null,
  )
  const [editingPin, setEditingPin] = useState<Pin | null>(null)
  const [isAddingPin, setIsAddingPin] = useState(false)
  const [search, setSearch] = useState('')
  const [minYear, setMinYear] = useState(MIN_YEAR)
  const [maxYear, setMaxYear] = useState(MAX_YEAR)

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
      id: Date.now(),
      title: '',
      date: new Date().toISOString().slice(0, 10),
      description: '',
      tags: [],
      coordinates: coords,
    }

    setIsAddingPin(false)
    setEditingPin(newPin)
  }

  const handleSavePin = (updatedPin: Pin) => {
    setPins((prev) => {
      const exists = prev.some((pin) => pin.id === updatedPin.id)

      if (exists) {
        return prev.map((pin) =>
          pin.id === updatedPin.id ? updatedPin : pin,
        )
      }

      return [...prev, updatedPin]
    })

    setSelectedId(updatedPin.id)
    setEditingPin(null)
  }

  const handleDeleteSelected = () => {
    if (!selectedPin) {
      return
    }

    const confirmed = window.confirm(
      `Удалить воспоминание «${selectedPin.title}»?`,
    )

    if (!confirmed) {
      return
    }

    setPins((prev) => prev.filter((pin) => pin.id !== selectedPin.id))
    setSelectedId(null)
    setEditingPin(null)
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
