# ЭТАП 1: Сборка Go-приложения
FROM golang:1.25-alpine AS build

WORKDIR /src

# Копируем go.mod и go.sum из корня контекста (Context Directory = ".")
COPY go.mod go.sum ./
RUN go mod download

# Копируем папку backend (где лежит main.go и api)
COPY backend ./backend

# Собираем бинарник
RUN CGO_ENABLED=0 go build -o /app/backend ./backend

# ЭТАП 2: Финальный образ
FROM node:22-alpine

WORKDIR /app

# Копируем собранный Go-бинарник из этапа сборки
COPY --from=build /app/backend ./backend

# Копируем схему Prisma (папка db внутри backend)
COPY backend/db ./prisma

# Устанавливаем Prisma 7 глобально, чтобы не использовать npx и не подхватить Prisma 8
RUN npm install -g prisma@7

# Переменная окружения (реальное значение задаётся в Render)
ENV DATABASE_URL="postgresql://..."

# Порт, который слушает Go-приложение
EXPOSE 1337

# Запускаем миграции и сам сервер
CMD ["sh", "-c", "prisma migrate deploy --schema=./prisma/schema.prisma && ./backend"]