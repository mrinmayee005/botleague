# BotLeague Clone Backend

This version serves the cloned website with an Express backend and MongoDB persistence.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and set your MongoDB connection:

```bash
PORT=4173
MONGODB_URI=mongodb://127.0.0.1:27017/botleague
JWT_SECRET=change-this-secret-before-production
```

3. Start MongoDB locally, then run:

```bash
npm start
```

Open:

```bash
http://localhost:4173/
```

## API Routes

- `POST /api/auth/register` with `name`, `email`, `password`
- `POST /api/auth/login` with `email`, `password`
- `POST /api/contact` with `role`, `name`, `location`, `enroll`
- `GET /api/health`
