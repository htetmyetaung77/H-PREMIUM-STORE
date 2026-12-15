# H-Premium Store ⭐

Telegram Mini App + Web App storefront (same URL works in Telegram and any browser) for Telegram Premium. Owner: @player00h.

## Features
- Catalog: Premium 1 month 26,000 / 45 days 35,000 / 2 months 47,000 / 3 months 72,000 / 6 months 92,000 / 1 year 172,000 MMK
- Gift Link: 3 months 65,000 / 6 months 86,000 / 1 year 155,000 MMK (full boost, warranty)
- Manual payment: KBZPay / WavePay / AYA Pay with screenshot upload + preview
- Order status tracking (PENDING → APPROVED → DELIVERED / REJECTED)
- Admin inbox: approve/reject/delivered, stats, buyer notified via bot
- Telegram initData HMAC auth, Myanmar + English premium dark glass/gold UI, responsive desktop + mobile
- Web guest checkout: no login needed — Telegram username + phone + screenshot; order code (HP-XXXXXXXX) + phone to track status. Admin remains Telegram-auth only
- Bot `/start` with Mini App button, webhook + menu button auto-configured

## Run locally
```bash
npm install
ALLOW_DEV_AUTH=true npm start   # in-memory storage, dev login
npm test
```

## Deploy (staging, Render)
1. Push to GitHub, create Render Blueprint from `render.yaml` (Docker, free, Singapore).
2. Create Neon Postgres (Singapore), set `DATABASE_URL` in Render env.
3. Create bot via @BotFather, set `BOT_TOKEN`, `SESSION_SECRET`, `TELEGRAM_WEBHOOK_SECRET` (letters/digits/_/- only), `WEBAPP_URL` = service URL.
4. Deploy. On startup the app sets webhook, menu button, commands and bot description automatically.
5. Admin: `ADMIN_TELEGRAM_IDS=8927464164`.

Secrets only in Render env — never in code/Git/chat. Without `DATABASE_URL` data is in-memory (dev only).
