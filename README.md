# UniConnect — Offline-First Campus Social Network

A capstone MVP following the supplied synopsis and progress report. It provides:
- student registration/login with JWT
- admin approval of pending student accounts (sample verification workflow)
- student profile, posts, likes, comments, connections, and direct messages
- Express REST API + MongoDB/Mongoose
- offline cache and queued post/like/comment operations in IndexedDB
- service worker caching of the frontend shell
- automatic sync when connectivity returns

## Important prototype notes
- This is a demonstration MVP, not a production-secure campus deployment.
- Student verification uses an administrator approval workflow; it does **not** validate real university records or college email addresses.
- The app uses local browser storage and a basic retry queue. Conflict resolution is intentionally simple (server receives queued operations in order).
- Do not commit `.env` secrets or real student data.

## Requirements
- Node.js 20+ and npm
- MongoDB locally or a MongoDB Atlas connection string

## 1. Backend
```bash
cd server
cp .env.example .env
# Edit MONGO_URI and JWT_SECRET
npm install
npm run dev
```
API runs at `http://localhost:5000`.

Seed an admin:
```bash
npm run seed:admin
```
Default seed values are in `.env.example`; change them before use.

## 2. Frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Vite runs at `http://localhost:5173`.

## 3. Build
```bash
cd client && npm run build
```

## Demo flow
1. Register a student.
2. Login as the seeded admin and approve the pending account from the Admin tab.
3. Login as the approved student.
4. Create posts, like/comment, browse student directory, connect, and message.
5. Load the app once while online; disconnect to try cached UI and queued post/like/comment actions.
6. Reconnect; queued actions are sent to the API and removed after successful sync.

## API summary
- `POST /api/auth/register`, `/api/auth/login`
- `GET /api/auth/me`
- `GET/PUT /api/users`, `GET /api/users/pending`, `PATCH /api/users/:id/approve`, `POST /api/users/:id/connect`
- `GET/POST /api/posts`, `POST /api/posts/:id/like`, `POST /api/posts/:id/comments`
- `GET/POST /api/messages/:userId`
- `GET /api/health`

## Architecture
React/Vite -> Express REST APIs -> MongoDB/Mongoose
Offline client -> IndexedDB cached posts + pending action queue -> sync on `online`
Service Worker -> caches frontend shell for repeat/offline visits
