import BinIcon from '../../assets/icons/deleteIcon.svg?react'
import ImageIcon from '../../assets/icons/imageIcon.svg?react'
import type { Pin } from '../../types'

type SidebarProps = {
    pin: Pin | null
    onEdit: () => void
    onDelete: () => void
}

export default function Sidebar({ pin, onEdit, onDelete }: SidebarProps) {
    if (!pin) {
        return (
            <aside className="sidebar">
                <div className="sidebar__empty">Выберите пин на карте</div>
            </aside>
        )
    }

    return (
        <aside className="sidebar">
            <div className="sidebar__photo">
                {pin.photo ? (
                    <img className="sidebar__image" src={pin.photo} alt={pin.title} />
                ) : (
                    <ImageIcon className="sidebar__photo-icon" />
                )}
            </div>

            <h2 className="sidebar__title">{pin.title}</h2>

            <div className="sidebar__date">
                {pin.date.toLocaleDateString('ru-RU')}
            </div>

            <p className="sidebar__description">{pin.description}</p>

            {pin.tags.length > 0 && (
                <ul className="tags">
                    {pin.tags.map((tag) => (
                        <li className="tags__item" key={tag}>
                            #{tag}
                        </li>
                    ))}
                </ul>
            )}

            <div className="sidebar__actions">
                <button className="sidebar__edit" type="button" onClick={onEdit}>
                    Изменить
                </button>

                <button
                    className="sidebar__delete"
                    type="button"
                    onClick={onDelete}
                    aria-label="Удалить воспоминание"
                >
                    <BinIcon
                        className="sidebar__delete-icon"
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </button>
            </div>
        </aside>
    )
}