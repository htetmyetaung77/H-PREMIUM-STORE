'use strict';
// Vercel serverless entry point. Render still runs `node server.js` unchanged.
// Static files are served by the app handler from ../public (see vercel.json
// includeFiles so public/** is bundled into the function).
const { handler, initDb, setupTelegram } = require('../server');

let initPromise = null;

function ensureInit() {
  if (!initPromise) {
    initPromise = (async () => {
      await initDb();
      // Webhook/menu setup once per cold start. Bounded wait so the first
      // request cannot hang on the Telegram API; failures are non-fatal and
      // retried on the next cold start.
      await Promise.race([
        setupTelegram().catch(() => {}),
        new Promise((r) => { const t = setTimeout(r, 10000); if (t.unref) t.unref(); }),
      ]);
    })();
    // Allow the next request to retry if init (e.g. DB) failed.
    initPromise.catch(() => { initPromise = null; });
  }
  return initPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureInit();
  } catch (e) {
    console.error('init failed', e && e.message);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'server init failed' }));
    }
    return;
  }
  return handler(req, res);
};
