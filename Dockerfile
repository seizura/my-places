FROM node:24-alpine AS front
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci --force
COPY frontend ./
RUN npm run build

FROM golang:1.25-alpine AS back
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY backend ./backend
RUN CGO_ENABLED=0 go build -o /app ./backend

FROM alpine:3.22
WORKDIR /srv
COPY --from=back /app /srv/app
COPY --from=front /app/dist /srv/static
ENV UPLOAD_DIR=/srv/uploads
EXPOSE 10000
CMD ["/srv/app"]
