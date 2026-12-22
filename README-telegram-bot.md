# Degen Telegram Alert Bot — Setup

This bot runs on GitHub Actions every 5 minutes, even when your website is closed. It:

- scans tokens on all chains in two lanes: **EARLY** (launched 10 min to 6 h ago, $8K to $250K market cap, score 58+) and **Momentum** (older proven movers, no market cap ceiling, score 65+). Fresh launches also come from the launchpad feed (pump.fun, bonk.fun, LaunchLab, four.meme)
- every safety rule (mint/freeze, honeypot, top holders, dev, insiders, serial deployers) applies to both lanes
- sends you the **CA**, the **reasons**, the deployer wallet info, and a **"Check it on the website"** button
- keeps monitoring every pick for 48 hours and sends a **SELL alert with the reason** when it sees a bad move (liquidity pulled, big dump from peak, sell pressure, dev wallet selling, rug flag)

## Files to upload to your repo

| File | Put it at |
|---|---|
| `scripts/degen_bot.mjs` | `scripts/degen_bot.mjs` |
| `.github/workflows/degen-bot.yml` | `.github/workflows/degen-bot.yml` |
| `meme-coin-scanner-v13.html` | repo root (it opens tokens from the Telegram link) |

The bot creates `data/degen-bot-state.json` by itself on the first run. Don't edit it.

## Steps

1. Open Telegram, search **@BotFather**, send `/newbot`, choose a name and a username ending in `bot`.
2. BotFather gives you a **token** like `123456:ABC...`. **Do not share it with anyone, not even in chat.**
3. In GitHub, go to your repo → **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `TELEGRAM_BOT_TOKEN`
   - Value: paste the token → **Add secret**
4. (Optional) To always get alerts without sending /start, add a second secret `TELEGRAM_CHAT_ID`:
   - Your own chat: message **@userinfobot** and copy your ID.
   - A channel: add your bot as an admin of the channel and use `@yourchannelname`.
5. (Optional) If your website link is different, open the **Variables** tab and add `SITE_URL` with the full link to your v13 page.
   Default: `https://gbadegesinstephen620.github.io/meme-coin-scanner/meme-coin-scanner-v13.html`
6. Upload the 3 files above and commit them.
7. Go to the **Actions** tab. If asked, click **"I understand my workflows, enable them"**. Open **Degen Telegram bot** → **Run workflow**.
8. Open your bot in Telegram and send `/start`. The bot replies on its next run (within about 5–15 minutes).

## Commands

- `/start` — turn alerts on
- `/stop` — turn alerts off
- `/status` — show the tokens the bot is watching now

## Good to know

- GitHub runs scheduled jobs every 5 minutes at best, and they are often 5–15 minutes late. Alerts are not instant.
- Sell alerts go to everyone subscribed, for every pick. The bot can't know which tokens you copied on the website.
- If your token ever leaks, send `/revoke` to @BotFather, then update the GitHub secret with the new one.
- Not financial advice. Always do your own research.
