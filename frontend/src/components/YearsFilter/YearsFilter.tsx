import CalendarIcon from '../../assets/icons/calendarIcon.svg?react'
import { MAX_YEAR, MIN_YEAR } from '../../constants'

type YearsFilterProps = {
    minYear: number
    maxYear: number
    onMinYearChange: (year: number) => void
    onMaxYearChange: (year: number) => void
}

export default function YearsFilter({
    minYear,
    maxYear,
    onMinYearChange,
    onMaxYearChange,
}: YearsFilterProps) {
    const span = MAX_YEAR - MIN_YEAR

    return (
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
                                left: `${((minYear - MIN_YEAR) / span) * 100}%`,
                                right: `${((MAX_YEAR - maxYear) / span) * 100}%`,
                            }}
                        />
                    </div>

                    <input
                        className="years__input"
                        type="range"
                        min={MIN_YEAR}
                        max={MAX_YEAR}
                        value={minYear}
                        onChange={(event) =>
                            onMinYearChange(Math.min(Number(event.target.value), maxYear))
                        }
                        aria-label="Минимальный год"
                    />

                    <input
                        className="years__input"
                        type="range"
                        min={MIN_YEAR}
                        max={MAX_YEAR}
                        value={maxYear}
                        onChange={(event) =>
                            onMaxYearChange(Math.max(Number(event.target.value), minYear))
                        }
                        aria-label="Максимальный год"
                    />
                </div>

                <span className="years__value">{maxYear}</span>
            </div>
        </div>
    )
}