# Netflix-style Movie Library

This project keeps the existing React/Vite frontend in `react-ds` and the Express/Mongoose API in `r-backend`.

## Requirements

- Node.js 20.19+ or 22.12+
- pnpm
- MongoDB running locally or a MongoDB connection URI

Set `MONGODB_URI` in `r-backend/.env` (see `r-backend/.env.example`). The API listens on port `5000` by default. Set `VITE_API_URL` in the frontend environment only if the API uses a different address.

## Run the application

Open two terminals from the project root.

Terminal 1 — backend:

```powershell
cd .\r-backend
pnpm install
pnpm dev
```

Terminal 2 — frontend:

```powershell
cd .\react-ds
pnpm install
pnpm dev
```

Open the Vite URL printed in the frontend terminal (normally `http://localhost:5173`).

## Routes

- `/home`
- `/search`
- `/movies`
- `/tv-shows`
- `/trending`
- `/playlist`
- `/profile`
- `/shuffle`
- `/movie/:id`
- `/login` and `/signup`

The catalog is read from MongoDB through `GET /movies`; the playlist and the signed-in profile are saved in browser local storage.

## Movie API

- `GET /movies` — list titles; supports `type`, `genre`, `trending`, and `sort` query parameters
- `GET /movies/:id` — get a title
- `POST /movies` — create a title
- `PUT /movies/:id` — update a title
- `DELETE /movies/:id` — delete a title
- `GET /api/health` — API/database connection status

Movie records accept `title`, `description`, `poster`, `backdrop`, `genre`, `year`, `rating`, `type`, `trailerUrl`, `videoUrl`, `isTrending`, `popularity`, `score`, and `cast`.
