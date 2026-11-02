import CalendarIcon from '../../assets/icons/calendarIcon.svg?react'

type YearsFilterProps = {
    minYear: number
    maxYear: number
    minLimit: number
    maxLimit: number
    onMinYearChange: (year: number) => void
    onMaxYearChange: (year: number) => void
}

export default function YearsFilter({
    minYear,
    maxYear,
    minLimit,
    maxLimit,
    onMinYearChange,
    onMaxYearChange,
}: YearsFilterProps) {
    const span = maxLimit - minLimit
    const isDisabled = span === 0

    const left = isDisabled ? 0 : ((minYear - minLimit) / span) * 100
    const right = isDisabled ? 0 : ((maxLimit - maxYear) / span) * 100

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
                            style={{ left: `${left}%`, right: `${right}%` }}
                        />
                    </div>

                    <input
                        className="years__input"
                        type="range"
                        min={minLimit}
                        max={maxLimit}
                        value={minYear}
                        disabled={isDisabled}
                        onChange={(event) =>
                            onMinYearChange(Math.min(Number(event.target.value), maxYear))
                        }
                        aria-label="Минимальный год"
                    />

                    <input
                        className="years__input"
                        type="range"
                        min={minLimit}
                        max={maxLimit}
                        value={maxYear}
                        disabled={isDisabled}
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