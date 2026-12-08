import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  ApiError,
  createPin,
  deletePin,
  getPins,
  getToken,
  loginUser,
  setToken,
  updatePin,
} from './api.ts'

type Call = { url: string; init: RequestInit }

let calls: Call[] = []
let store: Record<string, string> = {}

function mockFetch(status: number, body?: unknown) {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    const text = body === undefined ? null : JSON.stringify(body)
    return new Response(text, { status })
  }) as typeof fetch
}

function headersOf(call: Call) {
  return call.init.headers as Record<string, string>
}

const pin = {
  id: 7,
  title: 'Парк',
  date: '2024-05-10',
  description: 'Гуляли',
  tags: ['лето'],
  coordinates: [55.75, 37.62] as [number, number],
}

beforeEach(() => {
  calls = []
  store = {}

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (key in store ? store[key] : null),
      setItem: (key: string, value: string) => {
        store[key] = value
      },
      removeItem: (key: string) => {
        delete store[key]
      },
    },
  })
})

test('токен сохраняется и удаляется', () => {
  assert.equal(getToken(), null)

  setToken('abc')
  assert.equal(getToken(), 'abc')

  setToken(null)
  assert.equal(getToken(), null)
})

test('getPins отправляет токен и возвращает список', async () => {
  setToken('abc')
  mockFetch(200, [pin])

  const result = await getPins()

  assert.equal(calls[0].url, '/api/pins')
  assert.equal(calls[0].init.method, 'GET')
  assert.equal(headersOf(calls[0])['Authorization'], 'Bearer abc')
  assert.deepEqual(result, [pin])
})

test('без токена заголовок Authorization не отправляется', async () => {
  mockFetch(200, [])

  await getPins()

  assert.equal(headersOf(calls[0])['Authorization'], undefined)
})

test('loginUser отправляет логин и пароль в JSON', async () => {
  mockFetch(200, { id: 1, token: 'xyz' })

  const result = await loginUser('user', '123')

  assert.equal(calls[0].url, '/api/login')
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(headersOf(calls[0])['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(calls[0].init.body as string), {
    login: 'user',
    password: '123',
  })
  assert.deepEqual(result, { id: 1, token: 'xyz' })
})

test('ошибка сервера превращается в ApiError с текстом', async () => {
  mockFetch(401, { error: 'Неверный логин или пароль' })

  await assert.rejects(
    loginUser('user', 'bad'),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 401 &&
      error.message === 'Неверный логин или пароль',
  )
})

test('ошибка без тела получает текст по умолчанию', async () => {
  mockFetch(500)

  await assert.rejects(
    getPins(),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 500 &&
      error.message === 'Ошибка сервера',
  )
})

test('createPin отправляет POST на /api/pins', async () => {
  mockFetch(201, pin)

  const result = await createPin(pin)

  assert.equal(calls[0].url, '/api/pins')
  assert.equal(calls[0].init.method, 'POST')
  assert.deepEqual(result, pin)
})

test('updatePin отправляет PUT на адрес с id', async () => {
  mockFetch(200, pin)

  await updatePin(pin)

  assert.equal(calls[0].url, '/api/pins/7')
  assert.equal(calls[0].init.method, 'PUT')
})

test('deletePin отправляет DELETE и принимает пустой ответ 204', async () => {
  mockFetch(204)

  const result = await deletePin(7)

  assert.equal(calls[0].url, '/api/pins/7')
  assert.equal(calls[0].init.method, 'DELETE')
  assert.equal(result, undefined)
})
