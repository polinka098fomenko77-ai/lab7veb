# Сервіс інвентаризації

Лабораторна робота № 7. Облік речей (ноутбуків, проєкторів, меблів): назва, опис і фото.
Express.js 5, PostgreSQL, Docker.

## Запуск

Потрібні Git і Docker (Docker Desktop).

```bash
git clone https://github.com/polinka098fomenko77-ai/lab7veb.git
cd lab7veb
cp .env.sample .env
```

Відкрийте `.env` і задайте власний пароль у `DB_PASSWORD` (інші значення можна залишити).

```bash
docker compose up --build
```

Сервер: http://localhost:3000 (порт — `SERVER_PORT` у `.env`).
Перевірка стану: http://localhost:3000/health.

Зупинити: `docker compose down`. Дані та фото зберігаються в томах `db-data` і `photos`
і не зникають після перезапуску. `docker compose down --volumes` видаляє їх разом із томами.

## Аргументи командного рядка

Сервер запускається з трьома обов'язковими параметрами:

```bash
node src/server.js --host 0.0.0.0 --port 3000 --photos-dir ./photos
```

| Параметр | Скорочення | Що задає |
| --- | --- | --- |
| `--host` | `-H` | адреса, на якій слухає сервер |
| `--port` | `-p` | порт |
| `--photos-dir` | `-d` | директорія для файлів фото (створюється, якщо її немає) |

У контейнері значення беруться з `.env`: їх підставляє Compose у `command` в `compose.yaml`.
