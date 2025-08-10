# CartCompass API Starter

A tiny Node/Express API for your P0 price comparison site.

## Routes
- `GET /healthz` -> `{ ok: true }`
- `POST /compare` -> body `{ url?, title?, upc? }` returns an array of offers

## Env
- `PORT` (default 3001)
- `BBY_API_KEY` (optional Best Buy Open API key)
- `ALLOWED_ORIGINS` (comma separated list; leave empty to allow all)

## Run locally
```bash
npm install
npm start
```
