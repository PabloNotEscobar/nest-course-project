# NestJS Course Project

Учебный проект по пройденным темам NestJS. Включает PostgreSQL/TypeORM, CRUD Users/Employees/Departments/Tasks, JWT, refresh-token rotation, Redis cache + invalidation, login rate limit, password recovery, BullMQ jobs, Redis Pub/Sub, health checks, Swagger, S3-compatible object storage (MinIO локально), Docker Compose.

## Запуск
1. Скопируйте `.env.example` в `.env`.
2. Требуется Docker Desktop / Docker Engine и Node.js 22 (для локальной разработки без Docker).
3. `docker compose up --build`.
4. Swagger: http://localhost:3000/docs
5. Health: http://localhost:3000/api/v1/health
6. MinIO Console: http://localhost:9001 (minioadmin / minioadmin)
7. MailHog: http://localhost:8025

Первый пользователь регистрируется через `POST /api/v1/auth/register`; роль по умолчанию `user`. Для учебной проверки роли можно назначить вручную в PostgreSQL. Не используйте демонстрационные секреты/пароли в production.

## Основные endpoints
- POST `/api/v1/auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password`
- CRUD `/api/v1/employees`, `/api/v1/departments`, `/api/v1/tasks`
- POST/DELETE `/api/v1/employees/:id/image`
- GET `/api/v1/health`
- GET `/api/v1/health/redis`

## Важные учебные оговорки
- TypeORM `synchronize` включён только для локального учебного запуска. Перед production замените на migrations.
- S3 настроен на MinIO локально; для Beget S3 поменяйте endpoint/credentials/bucket в `.env`.
- BullMQ и прикладной Redis используют один Redis-сервер, но разные ключевые пространства/клиентские соединения.
- Redis Pub/Sub не гарантирует доставку отключённому подписчику. Для надёжных бизнес-событий используйте очередь и далее Outbox.
- Login rate limit работает fail-closed: если Redis недоступен, логин вернёт 503.
- Refresh token хранится в HttpOnly cookie; access token возвращается в JSON.
- Email восстановления пароля в локальной среде виден в MailHog: http://localhost:8025.
