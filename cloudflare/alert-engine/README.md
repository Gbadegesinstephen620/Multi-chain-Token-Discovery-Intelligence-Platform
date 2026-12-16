# SCANGEM Cloudflare Alert Engine

This Worker is deployed from GitHub Actions. It provides a small secure backend foundation for SCANGEM.

## Deployment

The repository workflow is `.github/workflows/deploy-cloudflare-worker.yml`. It runs manually from the GitHub Actions tab and deploys this folder using Wrangler.

Required GitHub repository secrets:

- `CLOUDFLARE_API_TOKEN` — account-owned Cloudflare API token with Workers Scripts Edit, scoped to the account that owns this Worker.
- `CLOUDFLARE_ACCOUNT_ID` — that Cloudflare account ID.

The Wrangler config targets the existing Worker named `scangem-alert-engine`.

## Cloudflare Worker secrets

In the existing Worker, keep these secrets in **Settings → Variables and Secrets**:

- `HELIUS_API_KEY` — already added by the owner. Never put this key in GitHub source code or frontend JavaScript.
- `TELEGRAM_BOT_TOKEN` — only needed for a future webhook migration.
- `TELEGRAM_WEBHOOK_SECRET` — only needed for a future webhook migration.

Deploying updated Worker code does not require adding the Helius key to GitHub.

## Routes

- `GET /health` — reports whether the Helius key and optional Telegram/KV configuration are present. It never returns secret values.
- `GET /helius-test` — makes a lightweight Solana mainnet `getHealth` RPC request through Helius and returns a sanitized result. It never returns the API key.
- `GET /helius-pump-history?address=SOLANA_WALLET` — checks up to 3,000 recent wallet transactions for Pump.fun `create` / `create_v2` instructions using Helius Parsed Events. Returns a bounded sample, scan coverage and credits used; results are cached for 15 minutes. This is Pump.fun-only, not a complete all-launchpad history. A partial result must not be treated as a lifetime launch count.
- `POST /telegram/webhook` — dormant until KV and Telegram secrets are configured.

## Telegram safety

**Do not set a Telegram webhook yet.** The existing GitHub Actions bot uses Telegram `getUpdates` polling. Telegram polling and webhook delivery cannot run simultaneously. Keep the current bot and workflow unchanged until a deliberate, tested cutover.

The Worker webhook route returns 503 until its KV binding and Telegram secrets exist. This does not affect the existing polling bot.

## Not implemented yet

- Token discovery or continuous monitoring inside this Worker.
- Syncing monitor state from the existing GitHub Actions bot.
- Web Push notifications or service-worker support.
- Telegram webhook registration or migration.

Do not describe the background alert engine as fully operational until those features are built and tested.
