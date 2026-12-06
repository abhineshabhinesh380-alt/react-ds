# Netflix-style Streaming App

This project keeps the existing React/Vite frontend in `react-ds` and the Express/Mongoose API in `r-backend`.

## Requirements

- Node.js 20.19+ or 22.12+ (the backend uses built-in `fetch`)
- pnpm
- MongoDB running locally or a MongoDB Atlas connection URI

Copy `r-backend/.env.example` to `r-backend/.env`. Configure `MONGODB_URI`, `FRONTEND_URL`, and independent random `JWT_SECRET` and `OTP_PEPPER` values (at least 32 characters). Signup creates an account directly and does not send an email verification code. For password-reset and contact-email OTP delivery, set `EMAIL_USER` to your Gmail address and `EMAIL_PASS` to a Google App Password (not your regular Gmail password). Generate both secrets locally and do not commit `.env` or paste credentials into chat.

Password-reset and contact-verification OTP use Gmail SMTP and accept email addresses only. Password-reset codes expire after five minutes, are stored as keyed hashes, and are limited to five verification attempts. Unknown or unverified accounts receive the same password-recovery response and are never sent a code. OTP delivery is not simulated: missing Gmail configuration returns a clear error.

Razorpay subscriptions are restricted to `rzp_test_` keys. Create four **monthly INR test plans** in the Razorpay dashboard at the prices shown in the UI (₹149, ₹199, ₹499, and ₹649) and put their IDs in the matching `RAZORPAY_PLAN_*` variables. Configure `RAZORPAY_WEBHOOK_SECRET` and the webhook URL `https://<your-api-host>/api/billing/webhook` for subscription lifecycle updates. Checkout and OTP features will report a clear configuration error until their real providers are set up.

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
- `/login`, `/signup`, `/forgot-password`, `/verify-otp`, `/reset-password`
- `/profile` (profile management and account settings at `/profile?section=account`), `/membership`, `/payment-methods`
- `/payment-result` (opened only after a real gateway result)

The catalog is read from MongoDB through `GET /movies`. Anonymous My List stays in browser storage; when a member signs in, the existing list is migrated once to their first profile. Signed-in profiles, settings, watchlist, and playback progress are stored in MongoDB.

Authentication uses JWTs in `HttpOnly`, `SameSite=Lax` cookies. Signup creates the user and initial profile, then signs them in without email verification. Password recovery uses `POST /api/auth/forgot-password`, `/api/auth/verify-otp`, `/api/auth/resend-otp`, and `/api/auth/reset-password`; the reset token is short-lived and single-use. Contact-email verification codes are short-lived, hashed in MongoDB, attempt-limited, and sent through configured Gmail SMTP. Password sign-in for existing accounts remains available by email or mobile number. Google sign-in is not enabled unless a Google OAuth integration is configured separately.

## Movie API

- `GET /movies` — list titles; supports `type`, `genre`, `trending`, and `sort` query parameters
- `GET /movies/:id` — get a title
- `POST /movies` — create a title (admin session required)
- `PUT /movies/:id` — update a title (admin session required)
- `DELETE /movies/:id` — delete a title (admin session required)
- `GET /api/health` — API/database connection status

Movie records accept `title`, `description`, `poster`, `backdrop`, `genre`, `year`, `rating`, `type`, `trailerUrl`, `videoUrl`, `isTrending`, `popularity`, `score`, and `cast`.

New signups always receive the regular user role; `ADMIN_EMAIL` does not grant admin access because signup no longer verifies email ownership. Existing database users can be promoted by an administrator directly in MongoDB.
