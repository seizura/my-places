# ЭТАП 1: Сборка Go-приложения
FROM golang:1.25-alpine AS build

WORKDIR /src

# Копируем go.mod и go.sum из корня контекста (так как Context Directory = ".")
COPY go.mod go.sum ./
RUN go mod download

# Копируем всю папку backend (где лежит main.go и api)
COPY backend ./backend

# Собираем бинарник. 
# ВАЖНО: Если main.go находится в backend/main.go, то путь ./backend
RUN CGO_ENABLED=0 go build -o /app/backend ./backend

# ЭТАП 2: Финальный образ
# Используем образ с Node.js, так как вам нужен npx и prisma
FROM node:22-alpine

WORKDIR /app

# Копируем собранный Go-бинарник из этапа сборки
COPY --from=build /app/backend ./backend

# Копируем файлы Prisma и зависимости Node.js
# ПРЕДПОЛОЖЕНИЕ: Схема prisma лежит в папке db, а package.json в корне или в backend.
# Если package.json нет, вам нужно будет добавить его в репозиторий или установить prisma глобально.
# Для простоты, если у вас есть package.json в корне, раскомментируйте строки ниже:
# COPY package*.json ./
# RUN npm install

# Копируем схему Prisma (проверьте путь, на скриншоте папка называется db)
COPY backend/db ./prisma

# Устанавливаем переменную окружения для Prisma
ENV DATABASE_URL="postgresql://..."

EXPOSE 1337

# Запускаем миграции и сам сервер
# Обратите внимание: бинарник называется backend, а не server.js
CMD ["sh", "-c", "npx prisma migrate deploy --schema=./prisma/schema.prisma && ./backend"]