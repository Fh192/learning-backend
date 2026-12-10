# Notes API

Учебный REST API для заметок на `node:http` со своим роутером и цепочкой middleware в стиле Koa. API работает с PostgreSQL через Prisma ORM 7 и адаптер `@prisma/adapter-pg`.

## Запуск

Требуются Node.js >= 26, Bun для установки зависимостей и запущенный PostgreSQL. TypeScript запускается напрямую, без сборки.

Для первого запуска создайте пустую базу PostgreSQL. Скопируйте шаблон окружения и укажите в `.env` строку подключения `DATABASE_URL`. У пользователя базы должны быть права на создание таблиц и изменение схемы.

```bash
cp .env.example .env
```

После настройки `.env` выполните:

```bash
bun install --frozen-lockfile
npm run migrate:up
npx prisma generate --config prisma7.config.ts
npm start
```

## Миграции

Модель `Note` описана в `prisma/schema.prisma`. SQL-миграции в `prisma/migrations/` создают таблицу `notes` и добавляют столбец `is_archived` со значением `false` по умолчанию. Prisma хранит историю их применения в таблице `_prisma_migrations`. Конфигурация `prisma7.config.ts` загружает `DATABASE_URL` из `.env`.

| Команда | Действие |
| ------- | -------- |
| `npm run migrate:create -- --name add-example-column` | Подготовить SQL новой миграции после изменения схемы для проверки перед применением |
| `npm run migrate:dev -- --name add-example-column` | Создать и применить миграцию после изменения схемы в локальной базе разработки |
| `npm run migrate:up` | Применить ожидающие миграции |
| `npx prisma generate --config prisma7.config.ts` | Сгенерировать Prisma Client в `src/generated/prisma/` |

После изменения `schema.prisma` заново сгенерируйте клиент.

Для существующей базы с миграциями `node-pg-migrate` сначала сверьте её схему с SQL-миграциями Prisma и зарегистрируйте уже выполненные изменения через `prisma migrate resolve --applied <имя_каталога_миграции> --config prisma7.config.ts`. Команда запуска для пустой базы попытается повторно создать таблицу `notes`, если применить её к такой базе без переноса истории.

## Переменные окружения

| Переменная     | По умолчанию          | Описание                    |
| -------------- | --------------------- | --------------------------- |
| `PORT`         | `3000`                | Порт сервера                |
| `CORS_ORIGINS` | `*`                   | Разрешённые origin для CORS |
| `DATABASE_URL` | —                     | Строка подключения к PostgreSQL для API и миграций |
| `BASE_URL`     | `http://localhost`    | Базовый URL                 |
| `CLUSTER`      | `false`               | Запуск воркеров по числу CPU |

## Эндпоинты

| Метод    | Путь           | Описание                                   |
| -------- | -------------- | ------------------------------------------ |
| `GET`    | `/health`      | Проверка работоспособности                 |
| `GET`    | `/notes`       | Список неархивированных заметок по возрастанию ID |
| `GET`    | `/notes/:id`   | Одна заметка                               |
| `POST`   | `/notes`       | Создать заметку (`201` + `Location`)       |
| `PATCH`  | `/notes/:id`   | Частично обновить заметку                  |
| `DELETE` | `/notes/:id`   | Удалить заметку (`204`)                    |

В `GET /notes` параметр `search` ищет подстроку в заголовке. Для пагинации используйте `limit` (от 1 до 100, по умолчанию 10) и `offset` (целое число от 0, по умолчанию 0). Параметр `isArchived` в URL приводит к ответу `400`, поскольку валидатор ожидает логическое значение, а параметры URL поступают строками.

`POST /notes` принимает JSON с обязательными полями `title` и `content`. После удаления пробелов по краям заголовок должен содержать от 1 до 30 символов, текст — от 1 до 500. В `PATCH` требуется хотя бы одно из этих полей. Дополнительно можно передать логическое поле `isArchived`. Если его опустить, обновление установит `isArchived` в `false`. Лимит тела запроса — 1 МБ.

```bash
curl -X POST localhost:3000/notes \
  -H 'content-type: application/json' \
  -d '{"title":"Hello","content":"World"}'
```

## Ошибки

Все ошибки возвращаются в едином формате:

```json
{ "error": { "code": 422, "message": "Unprocessable entity", "details": ["title"] } }
```

Коды: `400`, `404`, `405`, `413`, `415`, `422`, `500`.

## Устройство

- **Middleware** (`src/middleware`): `respond` → `requestId` → `logger` → `errorHandler` → `cors` → `body` → `router`
- **Request ID**: берётся из заголовка `x-request-id` или генерируется, возвращается в ответе
- **Хранение** в общей базе PostgreSQL. В режиме `CLUSTER=true` каждый воркер использует свой пул подключений к этой базе.
- **Graceful shutdown**: по `SIGINT`/`SIGTERM` сервер дожидается текущих запросов (до 10 с)

## Замеры cluster до перехода на PostgreSQL

| Эндпоинт       | Без cluster             | С cluster                |
| -------------- | ----------------------- | ------------------------ |
| `GET /health`  | 18 836 rps, p99 7 ms    | 63 062 rps, p99 3 ms     |
| `GET /notes`   | 5 850 rps, p99 27 ms    | 18 003 rps, p99 11 ms    |
