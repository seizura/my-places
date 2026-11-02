import { useState } from 'react'
import type { Pin } from '../../types'
import { toInputDate } from '../../utils/date'
import { readImage } from '../../utils/readImage'

type EditPinModalProps = {
    pin: Pin
    onSave: (pin: Pin) => void
    onClose: () => void
}

export default function EditPinModal({
    pin,
    onSave,
    onClose,
}: EditPinModalProps) {
    const [title, setTitle] = useState(pin.title)
    const [date, setDate] = useState(toInputDate(pin.date))
    const [description, setDescription] = useState(pin.description)
    const [tags, setTags] = useState(pin.tags.join(', '))
    const [photo, setPhoto] = useState(pin.photo ?? '')

    const handlePhotoChange = async (
        event: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = event.target.files?.[0]

        if (!file) {
            return
        }

        const result = await readImage(file)

        if (result) {
            setPhoto(result)
        }
    }

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        onSave({
            ...pin,
            title: title.trim() || 'Новое место',
            date: date ? new Date(date) : new Date(),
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
                aria-label="Редактирование воспоминания"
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
                                className="modal__preview"
                                src={photo}
                                alt="Предпросмотр фотографии"
                            />
                        )}

                        <input type="file" accept="image/*" onChange={handlePhotoChange} />

                        {photo && (
                            <button
                                className="modal__remove-photo"
                                type="button"
                                onClick={() => setPhoto('')}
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