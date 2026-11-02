export function readImage(file: File): Promise<string | null> {
    return new Promise((resolve) => {
        if (!file.type.startsWith('image/')) {
            resolve(null)
            return
        }

        const reader = new FileReader()

        reader.onload = () =>
            resolve(typeof reader.result === 'string' ? reader.result : null)
        reader.onerror = () => resolve(null)

        reader.readAsDataURL(file)
    })
}