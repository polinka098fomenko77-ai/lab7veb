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

Сторінки:

- http://localhost:3000/RegisterForm.html — форма реєстрації речі
- http://localhost:3000/SearchForm.html — форма пошуку за ідентифікатором
- http://localhost:3000/docs — документація API (Swagger UI)

Зупинити: `docker compose down`. Дані та фото зберігаються в томах `db-data` і `photos`
і не зникають після перезапуску. `docker compose down --volumes` видаляє їх разом із томами.

## Розробка і налагодження

У контейнері сервер запускається через `nodemon` (`npm run dev`). Папки `src` і `public`
та файл `openapi.yaml` підключені в контейнер з комп'ютера, тому після збереження змін
сервер перезапускається сам, без `docker compose up --build`.

Node.js запускається з `--inspect=0.0.0.0:9229`, порт 9229 відкритий назовні.
Підключення дебагера Chrome: `chrome://inspect` → Configure… → `localhost:9229` →
у розділі Remote Target натиснути **inspect**.

## Postman

Колекція: `collection.json` у корені репозиторію (File → Import). Змінна `baseUrl` = `http://localhost:3000`.
Тестові файли лежать у `postman/`: `photo.png`, `photo.jpg`, `not-image.txt`.
Файл для перевірки ліміту 5 МБ (код 413) не зберігається в репозиторії, його треба створити:

```bash
head -c 6000000 /dev/urandom > postman/big.bin
```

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

## API

Ресурс — **річ** (`items`). У кожної речі є ідентифікатор, назва, опис і фото.
Фото — **підресурс** речі: `/items/{id}/photo`. У JSON про річ замість самого зображення
повертається посилання на нього (`photoUrl`).

### Об'єкт «річ» (Item)

| Поле | Тип | Хто задає | Опис |
| --- | --- | --- | --- |
| `id` | integer | лише сервер | ідентифікатор: 1, 2, 3… |
| `name` | string | клієнт, обов'язково | назва, 1–100 символів (пробіли на краях обрізаються) |
| `description` | string | клієнт, необов'язково | опис, до 1000 символів; якщо не передано — `""` |
| `photoUrl` | string або null | лише сервер | посилання на фото `/items/{id}/photo` або `null`, якщо фото ще немає |

Фото: JPEG, PNG, GIF або WebP, не більше 5 МБ. Тип визначається за вмістом файлу,
а не за назвою чи типом, який повідомив клієнт.

### Операції

| № | Дія | Метод і шлях | Тіло запиту (Content-Type) | Успішна відповідь | Помилки |
| --- | --- | --- | --- | --- | --- |
| — | форма реєстрації | `GET /RegisterForm.html` | — | 200, `text/html` | 405 |
| — | форма пошуку | `GET /SearchForm.html` | — | 200, `text/html` | 405 |
| 1 | зареєструвати річ | `POST /items` | `multipart/form-data`: `inventory_name`* (назва), `description`, `photo` (файл) | 201, `application/json` Item, заголовок `Location: /items/{id}` | 400, 413, 415, 405 |
| 2 | перелік речей | `GET /items` | — | 200, `application/json` масив Item | 405 |
| 3 | одна річ | `GET /items/{id}` | — | 200, `application/json` Item | 400, 404, 405 |
| 4 | змінити назву та/або опис | `PATCH /items/{id}` | `application/json`: `name`, `description` (хоча б одне) | 200, `application/json` Item | 400, 404, 415, 405 |
| 5 | отримати фото | `GET /items/{id}/photo` | — | 200, `image/jpeg` / `image/png` / `image/gif` / `image/webp` | 400, 404, 405 |
| 6 | замінити (додати) фото | `PUT /items/{id}/photo` | `multipart/form-data`: `photo`* (файл) | 200 (фото замінено) або 201 + `Location` (фото не було), `application/json` Item | 400, 404, 413, 415, 405 |
| 7 | видалити річ | `DELETE /items/{id}` | — | 204, без тіла | 400, 404, 405 |
| 8 | пошук за ідентифікатором | `GET /search?id={id}&includePhoto=on` | — (дані в рядку запиту) | 200, `application/json` Item; без `includePhoto` — без поля `photoUrl` | 400, 404, 405 |
| — | стан сервера і бази | `GET /health` | — | 200 `{"status":"ok","database":"up"}` | 503 (база недоступна), 405 |
| — | документація | `GET /docs` | — | 200, сторінка Swagger UI | — |

\* — обов'язкове поле. Параметр шляху `{id}` — ціле число більше 0.
Будь-яка операція з базою може повернути **500**, якщо база недоступна.

### Коди помилок

Усі помилки мають однаковий формат: `{"error": "МАШИННИЙ_КОД", "message": "опис для людини"}`.

| Код стану | `error` | Коли |
| --- | --- | --- |
| 400 | `INVALID_ID` | `{id}` або параметр `id` пошуку не є цілим числом > 0 (чи не переданий) |
| 400 | `NAME_REQUIRED` | назву не передано або вона порожня |
| 400 | `INVALID_FIELD` | поле задовге, не текст, або передано поле, яке не можна задавати (`id`, `photoUrl`…) |
| 400 | `NO_FIELDS` | у PATCH немає ні `name`, ні `description` |
| 400 | `INVALID_JSON` | тіло PATCH не є коректним JSON-об'єктом |
| 400 | `PHOTO_REQUIRED` | у PUT фото не передано файл `photo` |
| 400 | `INVALID_PHOTO` | файл не є зображенням JPEG, PNG, GIF чи WebP |
| 404 | `ITEM_NOT_FOUND` | речі з таким `id` немає |
| 404 | `PHOTO_NOT_FOUND` | річ є, але фото ще не завантажене |
| 404 | `NOT_FOUND` | такого шляху немає |
| 405 | `METHOD_NOT_ALLOWED` | шлях існує, але метод не підтримується; заголовок `Allow` перелічує дозволені методи |
| 413 | `PHOTO_TOO_LARGE` | файл більший за 5 МБ |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | неправильний `Content-Type` тіла (наприклад, PATCH не в JSON) |
| 500 | `INTERNAL_ERROR` | внутрішня помилка, наприклад база даних недоступна |
