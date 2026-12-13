/**
 * SCANGEM Alert Engine — Cloudflare Worker (phase 1)
 *
 * Telegram webhook receiver and subscriber store.
 * Required Worker bindings:
 *   KV namespace binding: SCANGEM_KV
 *   Secret: TELEGRAM_BOT_TOKEN
 *   Secret: TELEGRAM_WEBHOOK_SECRET
 *
 * This phase does NOT replace the existing GitHub Actions scanner.
 * Do not set the Telegram webhook until the old getUpdates polling bot
 * has been paused, otherwise Telegram will reject one of the two modes.
 */

const SITE_URL = "https://scangem.github.io/meme-coin-scanner/meme-coin-scanner-v13.html";
const STATE_KEY = "telegram:state";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function readState(env) {
  const raw = await env.SCANGEM_KV.get(STATE_KEY);
  if (!raw) return { subscribers: [], picks: [], updatedAt: null };
  try {
    const value = JSON.parse(raw);
    return {
      subscribers: Array.isArray(value.subscribers) ? value.subscribers.map(String) : [],
      picks: Array.isArray(value.picks) ? value.picks : [],
      updatedAt: value.updatedAt || null
    };
  } catch {
    return { subscribers: [], picks: [], updatedAt: null };
  }
}

async function writeState(env, state) {
  state.updatedAt = new Date().toISOString();
  await env.SCANGEM_KV.put(STATE_KEY, JSON.stringify(state));
}

async function telegram(env, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    console.error("Telegram API error", method, response.status, result.description || "");
  }
  return result;
}

async function reply(env, chatId, text) {
  return telegram(env, "sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true
  });
}

async function handleTelegramUpdate(update, env) {
  const message = update && (update.message || update.edited_message);
  if (!message || !message.text || !message.chat) return;
  const chatId = String(message.chat.id);
  const command = message.text.trim().split(/\s|@/)[0].toLowerCase();
  const state = await readState(env);

  if (command === "/start") {
    if (!state.subscribers.includes(chatId)) state.subscribers.push(chatId);
    await writeState(env, state);
    await reply(env, chatId,
      "You're subscribed to SCANGEM Degen alerts.\n\n" +
      "I'll send token alerts when the monitoring engine is connected.\n\n" +
      "/status — subscription and monitoring status\n" +
      "/stop — turn alerts off\n\n" +
      "Not financial advice. Meme coins are high risk; always do your own research."
    );
    return;
  }

  if (command === "/stop") {
    state.subscribers = state.subscribers.filter(id => id !== chatId);
    await writeState(env, state);
    await reply(env, chatId, "SCANGEM alerts are off. Send /start any time to subscribe again.");
    return;
  }

  if (command === "/status") {
    const active = state.picks.filter(p => p && p.status !== "done");
    const status = state.subscribers.includes(chatId) ? "Subscribed" : "Not subscribed";
    await reply(env, chatId,
      `SCANGEM Alert Engine\nSubscription: ${status}\nTokens in synced monitor state: ${active.length}\n\nThe background scanner migration is not active yet.`
    );
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      const state = await readState(env);
      return json({
        ok: true,
        service: "SCANGEM Alert Engine",
        phase: "telegram-webhook-foundation",
        kvConfigured: Boolean(env.SCANGEM_KV),
        botTokenConfigured: Boolean(env.TELEGRAM_BOT_TOKEN),
        webhookSecretConfigured: Boolean(env.TELEGRAM_WEBHOOK_SECRET),
        subscribers: state.subscribers.length,
        note: "This foundation does not replace the existing scanner yet."
      });
    }

    if (request.method === "POST" && url.pathname === "/telegram/webhook") {
      if (!env.SCANGEM_KV || !env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
        return json({ ok: false, error: "Worker bindings or secrets are missing." }, 503);
      }
      const supplied = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
      if (supplied !== env.TELEGRAM_WEBHOOK_SECRET) {
        return json({ ok: false, error: "Unauthorized." }, 401);
      }
      let update;
      try { update = await request.json(); }
      catch { return json({ ok: false, error: "Invalid JSON." }, 400); }
      try {
        await handleTelegramUpdate(update, env);
        return json({ ok: true });
      } catch (error) {
        console.error("Webhook handler failed", error && error.message);
        return json({ ok: false }, 500);
      }
    }

    return json({ error: "Not found. Try GET /health." }, 404);
  }
};
