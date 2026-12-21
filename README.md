# H-Premium Store ⭐

Telegram Mini App + Web App storefront (same URL works in Telegram and any browser) for Telegram Premium. Owner: @player00h.

## Features
- MMK VIP: first month 26,000 / monthly renewal 16,000 MMK (first purchase by MMK required, error-free)
- RP Service: RP fill + Premium 1 month — No Login 23,000 / Login 26,000 MMK (RP-restricted accounts)
- Telegram Premium Normal (Myanmar/Android): 3m 72,000 / 6m 92,000 / 1y 172,000 MMK
- Premium USD (iOS/other country): 1m login 24,000 MMK
- Telegram Stars: 50 = 4,200 / 100 = 8,400 MMK
- AI & Apps: Gemini Pro 6 months 20,000 / Alight Motion 1 year 5,000 MMK
- VPN: Express VPN 3,000 / JP Outline 4,500 / SG Outline 5,500 MMK
- Telegram Premium Gift Link: 3m 66,000 / 6m 88,000 / 1y 165,000 MMK. Prices may change.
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
