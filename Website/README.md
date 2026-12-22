# Northsidebaseballequipme

## Run locally

Prerequisites: Node.js 20.19+ (or 22.12+) and MongoDB.

1. Copy `server/.env.example` to `server/.env` and set your MongoDB Atlas connection string, database name, Gmail App Password, private shipment administrator token, and `PUBLIC_APP_URL`. Set `PUBLIC_APP_URL` to the website's public HTTPS origin in production; the local example points to Vite. Keep the actual `.env` file private; it is ignored by Git. Replace the MongoDB username and password placeholders with your Atlas database credentials, URL-encoding special characters in either value. Generate a long token in PowerShell with `(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")` and assign it to `SHIPMENT_ADMIN_TOKEN`. For Gmail SMTP, enable 2-Step Verification and create an App Password; use it for `SMTP_PASSWORD`, not your normal Gmail password.

2. Run the frontend and API together. The API loads `server/.env`, creates the required indexes, and syncs the bundled catalog into MongoDB:

   ```powershell
   npm run dev
   ```

The API also has a `npm run server` script if you want to run it separately. Vite proxies `/api` requests to `http://127.0.0.1:3001`. Set `API_PORT` to change the API port and update the Vite proxy to match.

If `MONGODB_URI` is not set, the API starts in read-only mode: the catalog still loads, and `/api/health` reports `"read-only"`. Account creation, password recovery, manual payment requests, contact submissions, and order history require MongoDB. Password recovery requires `SMTP_USER` and `SMTP_PASSWORD`; in production it also requires `PUBLIC_APP_URL` to be set to the public HTTPS origin so reset links point to the live website. Payment requests require SMTP settings so the admin can be notified; they are sent to `ADMIN_EMAIL`, which defaults to `northsidebaseballequipment@gmail.com`. Contact form messages continue to use `CONTACT_EMAIL` (or `SMTP_USER` if it is unset). If MongoDB is unreachable, startup reports a connection error rather than silently disabling persistence.

## Deploy to Vercel

Set the Vercel project root directory to `Website` if the repository root contains this folder. Vercel builds the frontend with `npm run build` into `dist`; `vercel.json` rewrites production `/api/*` requests to the shared Node.js function in `api/index.js`.
The frontend calls the API using same-origin `/api/...` URLs; it does not use a production `localhost` URL. The `localhost:3001` proxy in `vite.config.js` is only for local development and Vite preview.

Add these server-side environment variables in Vercel and redeploy:

- `MONGODB_URI` — MongoDB Atlas connection string. The Atlas integration variable `BASEBALL_COLLECTIONS_MONGODB_URI` is also supported; `MONGODB_URI` takes precedence when both are set.
- `MONGODB_DATABASE` — database name; defaults to `baseball_collections`.
- `SHIPMENT_ADMIN_TOKEN` — random secret of at least 32 characters for shipment administration.
- `PUBLIC_APP_URL` — the deployed HTTPS website URL, required for password-reset links.
- `SMTP_USER` and `SMTP_PASSWORD` — optional Gmail address and Gmail App Password for contact, account recovery, and order emails.

Optional mail settings are `SMTP_HOST` (`smtp.gmail.com` by default), `SMTP_PORT` (`465`), `SMTP_SECURE` (`true`), `ADMIN_EMAIL`, and `CONTACT_EMAIL`. Keep credentials server-side: do not prefix secrets with `VITE_` or commit them in `.env` files.

## API

- `GET /api/health` — verifies the API and MongoDB connection.
- `GET /api/products` — reads the product catalog from MongoDB.
- `POST /api/contact` — stores `{ "name", "email", "message" }` in MongoDB and emails it to `CONTACT_EMAIL` using Gmail SMTP.
- `POST /api/auth/signup` and `POST /api/auth/login` — create an account or start a session. Email is the login ID; passwords require at least 12 characters.
- `POST /api/auth/password-reset-requests` — emails a one-time reset link when an account exists. Responses do not reveal whether the email is registered; links expire in one hour.
- `POST /api/auth/password-resets` — changes the password using a valid reset token, then revokes all active customer sessions.
- `GET /api/auth/me` and `POST /api/auth/logout` — restore or end the HttpOnly, SameSite session.
- `GET /api/account/orders` — lists the authenticated customer's inquiry history.
- `POST /api/order-inquiries` — submits an authenticated customer's manual payment request with `{ "message", "currency", "items": [{ "productId", "quantity" }] }`. Customer identity, product names, and prices are loaded from MongoDB/server session; the client cannot set them. The request is saved with `awaiting_admin_follow_up` status and emailed to the admin inbox to arrange payment and shipping manually.
- `GET /api/admin/orders` — lists payment requests for staff. Requires `Authorization: Bearer <SHIPMENT_ADMIN_TOKEN>`.
- `PUT /api/admin/orders/:id/shipment` — confirms or updates payment and shipment details for an order. Paid updates include a carrier, tracking number, status, and optional location, customer message, and estimated delivery date. Requires the shipment administrator token.

Contact submissions, accounts, sessions, and payment requests are persisted in MongoDB. Contact submissions and admin payment-request notifications are sent via Gmail SMTP; the submitter/customer's address is set as Reply-To. Passwords are stored as scrypt hashes, and the browser receives only a random HttpOnly session cookie; the database stores a hash of the session token. Payment requests and their line items are tied to the signed-in customer. This flow does not process payments: staff must verify a payment before marking it paid in `/fulfillment`. Staff can then add real carrier updates there; each update is emailed to the customer, and signed-in customers see their own shipment details and timeline at `/track`, refreshed every 15 seconds. Shipment emails require `SMTP_USER` and `SMTP_PASSWORD`. The shipment administrator token stays in server configuration and is entered only in the staff page for the current browser session. The standalone downloaded demo's random shipment generator is not used.

## Checks

```powershell
npm run test:server
npm run lint
npm run build
```
