import { useMemo, useState } from 'react'
import EditPinModal from './components/EditPinModal/EditPinModal'
import Header from './components/Header/Header'
import MapView from './components/MapView/MapView'
import Sidebar from './components/Sidebar/Sidebar'
import YearsFilter from './components/YearsFilter/YearsFilter'
import type { Pin } from './types'
import './App.css'

export default function App() {
  const [pins, setPins] = useState<Pin[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editingPin, setEditingPin] = useState<Pin | null>(null)
  const [isAddingPin, setIsAddingPin] = useState(false)
  const [search, setSearch] = useState('')
  const [chosenMinYear, setChosenMinYear] = useState<number | null>(null)
  const [chosenMaxYear, setChosenMaxYear] = useState<number | null>(null)

  const selectedPin = pins.find((pin) => pin.id === selectedId) ?? null

  const { minLimit, maxLimit } = useMemo(() => {
    const currentYear = new Date().getFullYear()

    if (pins.length === 0) {
      return { minLimit: currentYear, maxLimit: currentYear }
    }

    const years = pins.map((pin) => pin.date.getFullYear())
    const minPinYear = Math.min(...years)
    const maxPinYear = Math.max(...years)

    if (pins.length === 1) {
      return {
        minLimit: minPinYear,
        maxLimit: Math.max(maxPinYear, currentYear),
      }
    }

    return { minLimit: minPinYear, maxLimit: maxPinYear }
  }, [pins])

  const maxYear = Math.min(chosenMaxYear ?? maxLimit, maxLimit)
  const minYear = Math.min(Math.max(chosenMinYear ?? minLimit, minLimit), maxYear)

  const filteredPins = useMemo(() => {
    const query = search.trim().toLowerCase()

    return pins.filter((pin) => {
      const year = pin.date.getFullYear()

      return (
        year >= minYear &&
        year <= maxYear &&
        (!query || pin.title.toLowerCase().includes(query))
      )
    })
  }, [pins, search, minYear, maxYear])

  const handleMinYearChange = (year: number) => {
    setChosenMinYear(year <= minLimit ? null : year)
  }

  const handleMaxYearChange = (year: number) => {
    setChosenMaxYear(year >= maxLimit ? null : year)
  }

  const handleMapClick = (coordinates: [number, number]) => {
    if (!isAddingPin) {
      return
    }

    setIsAddingPin(false)
    setEditingPin({
      id: Date.now(),
      title: '',
      date: new Date(),
      description: '',
      tags: [],
      coordinates,
    })
  }

  const handleSavePin = (updatedPin: Pin) => {
    setPins((prev) =>
      prev.some((pin) => pin.id === updatedPin.id)
        ? prev.map((pin) => (pin.id === updatedPin.id ? updatedPin : pin))
        : [...prev, updatedPin],
    )

    setSelectedId(updatedPin.id)
    setEditingPin(null)
  }

  const handleDeleteSelected = () => {
    if (!selectedPin) {
      return
    }

    if (!window.confirm(`Удалить воспоминание «${selectedPin.title}»?`)) {
      return
    }

    setPins((prev) => prev.filter((pin) => pin.id !== selectedPin.id))
    setSelectedId(null)
    setEditingPin(null)
  }

  return (
    <div className="app">
      <Header
        search={search}
        isAddingPin={isAddingPin}
        onSearchChange={setSearch}
        onToggleAddingPin={() => setIsAddingPin((prev) => !prev)}
      />

      <hr />

      <YearsFilter
        minYear={minYear}
        maxYear={maxYear}
        minLimit={minLimit}
        maxLimit={maxLimit}
        onMinYearChange={handleMinYearChange}
        onMaxYearChange={handleMaxYearChange}
      />

      <hr />

      <div className="main">
        <MapView
          pins={filteredPins}
          selectedId={selectedId}
          onSelectPin={setSelectedId}
          onMapClick={handleMapClick}
        />

        <Sidebar
          pin={selectedPin}
          onEdit={() => selectedPin && setEditingPin(selectedPin)}
          onDelete={handleDeleteSelected}
        />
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