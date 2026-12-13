# SCANGEM Cloudflare Alert Engine — Phase 1

This folder contains the first safe migration step: a Telegram webhook receiver and subscriber store.

## Important migration rule

**Do not set the Telegram webhook yet.** The existing GitHub Actions bot currently uses Telegram `getUpdates` polling. Telegram polling and webhook delivery cannot be active at the same time. Keep the current bot running until a deliberate cutover plan is ready.

This phase also does **not** run token discovery or monitoring. It establishes the webhook foundation first; the scanner and monitor migration comes after the Worker is deployed and its storage is tested.

## Worker setup

1. Create/open the Cloudflare Worker named `scangem-alert-engine`.
2. In the Worker's **Settings → Variables and Secrets**, add:
   - Secret `TELEGRAM_BOT_TOKEN`: the existing bot token from BotFather.
   - Secret `TELEGRAM_WEBHOOK_SECRET`: a newly generated random string of 32+ characters. Keep it private.
3. Create a Workers KV namespace named `SCANGEM_ALERTS`.
4. Add a KV binding:
   - Variable name: `SCANGEM_KV`
   - KV namespace: `SCANGEM_ALERTS`
5. Replace the starter Worker code with `worker.js` and deploy.
6. Open `https://YOUR-WORKER.workers.dev/health`. It should return JSON with `ok: true`, `kvConfigured: true`, `botTokenConfigured: true`, and `webhookSecretConfigured: true`.

## Routes

- `GET /health` — reports configuration status without exposing secrets.
- `POST /telegram/webhook` — accepts Telegram updates only when the Telegram secret-token header matches `TELEGRAM_WEBHOOK_SECRET`.

## Commands

- `/start` — subscribe the chat in KV.
- `/stop` — remove the chat from the subscriber list.
- `/status` — report subscription and synced-pick count.

## Not included yet

- Telegram webhook registration / cutover from the existing polling bot.
- Token discovery, deep safety checks, or continuous token monitoring.
- Browser Web Push / service worker.
- Syncing the existing GitHub Actions monitor state into this Worker.

Do not claim the alert system is fully live until those pieces are implemented and tested.
