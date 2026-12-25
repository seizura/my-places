import type { Pin } from './types.ts'

const TOKEN_KEY = 'token'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()

  // для FormData браузер сам выставит Content-Type с boundary
  const isForm = body instanceof FormData

  if (body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    let message = 'Ошибка сервера'
    try {
      const data = await response.json()
      message = data.error ?? message
    } catch {
      // ответ без тела
    }
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return response.json()
}

type AuthResult = { id: number; token: string }

export function loginUser(login: string, password: string) {
  return request<AuthResult>('/login', 'POST', { login, password })
}

export function registerUser(login: string, password: string) {
  return request<AuthResult>('/register', 'POST', { login, password })
}

export function getPins() {
  return request<Pin[]>('/pins')
}

export function createPin(pin: Pin) {
  return request<Pin>('/pins', 'POST', pin)
}

export function updatePin(pin: Pin) {
  return request<Pin>(`/pins/${pin.id}`, 'PUT', pin)
}

export function deletePin(id: number) {
  return request<void>(`/pins/${id}`, 'DELETE')
}

export function uploadPhoto(id: number, file: File) {
  const form = new FormData()
  form.append('photo', file)
  return request<{ photo: string }>(`/pins/${id}/photo`, 'POST', form)
}

export function deletePhoto(id: number) {
  return request<void>(`/pins/${id}/photo`, 'DELETE')
}
