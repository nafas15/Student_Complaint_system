# Student Voice — Backend

Node.js HTTP server and REST API for **Student Voice** (Faculty of Science · University of Ruhuna), using Node's built-in `node:http` and `node:sqlite`.

## Scripts

Run inside the `backend/` folder:

```bash
npm install
npm run init-db
npm run dev   # development with auto-reload (nodemon)
npm start     # production start
```

## Endpoints

- `GET /api/health`
- `GET /api/guidelines` (optional `?lang=en|si|ta`)
- `POST /api/verification/send`
- `GET /api/verification/session/:id`
- `POST /api/verification/resend`
- `POST /api/verification/verify`
- `GET /api/cases/track?ref=...`
- `POST /api/staff/login`
