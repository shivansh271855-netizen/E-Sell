# Your Ebook Store

A working website to list your ebooks, take payments with Razorpay, and let
buyers download their purchases after paying — with accounts so they can
come back and re-download anytime.

## What's included

- **Catalog page** — every ebook you've added, with cover, price, and a buy button
- **Book pages** — description, price, and a buy/add-to-cart button
- **Accounts** — readers sign up, log in, and keep a permanent library of what they've bought
- **Cart + Razorpay checkout** — readers can buy multiple books at once; payment is verified on the server before any book is unlocked (this matters — never trust the browser alone for payment confirmation)
- **My Library** — every book a reader has bought, with a download button, forever
- **Admin panel** (only visible to you) — add new ebooks with a cover image and the actual file, see total sales, delete books

## Running it on your own computer first

1. Install [Node.js](https://nodejs.org) if you don't have it (version 18 or higher).
2. Open a terminal in this folder and run:
   ```
   npm install
   ```
3. Copy `.env.example` to a new file called `.env`:
   ```
   cp .env.example .env
   ```
4. Open `.env` and fill in:
   - `SESSION_SECRET` — any long random string (mash the keyboard)
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the login you'll use to manage your store
   - `STORE_NAME` — whatever you want to call your shop
   - Leave the Razorpay keys as placeholders for now — see below
5. Start the site:
   ```
   npm start
   ```
6. Open `http://localhost:3000` in your browser. The admin account from step 4 is created automatically the first time you start the server.
7. Log in at `/login` with your admin email/password, then go to `/admin` to add your first book.

## Setting up Razorpay (so you can actually get paid)

1. Create an account at [razorpay.com](https://razorpay.com) and complete their KYC/business verification (needed before you can accept *live* payments — this can take a day or two, so do it early).
2. While that's pending, go to **Settings → API Keys** in the Razorpay dashboard and generate a **Test Mode** key pair.
3. Put those into your `.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
   ```
4. Restart the server. You can now test the full checkout using Razorpay's [test card numbers](https://razorpay.com/docs/payments/payments/test-card-upi-details/) — no real money moves.
5. Once your Razorpay account is verified, switch to your **Live Mode** keys in `.env` and you're accepting real payments.

## Adding your ebooks

Go to `/admin/books/new` while logged in as admin. For each book you'll provide:
- Title, author, description, price (in rupees)
- A cover image (JPG/PNG/WEBP) — optional but strongly recommended
- The actual ebook file (PDF or EPUB) — this is exactly what buyers will receive

There's no limit on how many books you add — your "growing collection" is fully supported.

## Putting it live on the internet

This site needs a server that can keep running and keep files on disk (it stores your uploaded ebooks and a small database file). That rules out purely static hosts. Two easy, cheap (often free-tier) options that work well for this:

### Option A: Render.com (recommended, easiest)
1. Push this folder to a GitHub repository (ask me if you want help with this part).
2. On [render.com](https://render.com), create a **New Web Service**, connect your GitHub repo.
3. Build command: `npm install` — Start command: `npm start`
4. Add a **persistent disk** mounted at `/data` (Render's free tier has limited persistent disk; check current pricing) — or start with their ephemeral disk while testing, then add a disk before you rely on it for real sales.
5. Add your `.env` values under Render's "Environment" tab (not as a file — paste each variable).
6. Deploy. Render gives you a free `.onrender.com` URL; you can connect a custom domain later in the same dashboard.

### Option B: Railway.app
Very similar flow to Render — connect your GitHub repo, set the same environment variables, add a volume for persistent storage, deploy.

### A note on Vercel/Netlify
These are excellent for static sites but don't support the kind of always-on server with persistent file storage this project needs, so I'd steer clear for this particular project.

## Things worth knowing

- **Passwords** are hashed (never stored in plain text).
- **Payments are verified server-side** using Razorpay's signature check — a buyer can't trick the site into unlocking a book without actually paying.
- **Downloads are gated** — only someone who has actually paid for a book (checked against their order history) can download it.
- The database is a single JSON file at `data/db.json`. This is perfectly fine for a personal store with a handful to a few hundred books and moderate traffic. If you ever outgrow it (thousands of orders, multiple admins editing at once), the next step would be a real database like PostgreSQL — happy to help with that migration when the time comes.
- **Back up `data/db.json` and the `uploads/` folder regularly** once you're live — that's where your sales records and your actual ebook files live.

## Changing the admin password later

There's no "change password" screen yet. The simplest way for now: stop the server, open `data/db.json`, and ask me to generate a new password hash for you to paste in — or I can add a proper "change password" page if you'd like.

## If something breaks

Come back and tell me what you were doing and what error you saw (screenshots help) — I can fix bugs, add features (multiple cover images, discount codes, EPUB previews, an "edit book" page, email receipts, etc.), or help with the deployment steps above.
