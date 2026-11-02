import MapIcon from '../../assets/icons/mapIcon.svg?react'
import PlusIcon from '../../assets/icons/plusIcon.svg?react'
import SearchIcon from '../../assets/icons/searchIcon.svg?react'

type HeaderProps = {
    search: string
    isAddingPin: boolean
    onSearchChange: (value: string) => void
    onToggleAddingPin: () => void
}

export default function Header({
    search,
    isAddingPin,
    onSearchChange,
    onToggleAddingPin,
}: HeaderProps) {
    return (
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
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Поиск"
                        aria-label="Поиск воспоминаний"
                    />
                </label>

                <button
                    className={`actions__add-pin${isAddingPin ? ' actions__add-pin--active' : ''}`}
                    type="button"
                    onClick={onToggleAddingPin}
                    aria-pressed={isAddingPin}
                >
                    <PlusIcon className="actions__add-icon" aria-hidden="true" />
                    {isAddingPin ? 'Выберите место' : 'Добавить пин'}
                </button>
            </div>
        </header>
    )
}