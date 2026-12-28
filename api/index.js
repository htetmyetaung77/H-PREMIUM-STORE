'use strict';
// Vercel serverless entry point. Render still runs `node server.js` unchanged.
// Static files are served by the app handler from ../public (see vercel.json
// includeFiles so public/** is bundled into the function).
const { handler, initDb, setupTelegram } = require('../server');

let initPromise = null;
let initDone = false;

// Kick DB init + Telegram registration in parallel, in the background.
// Previously the first request on a cold instance waited for 9 sequential
// DB queries and then Telegram setup (up to 10s) before being served at
// all — that is the ~1 minute /start delay when Neon was slow to wake.
function ensureInit() {
  if (!initPromise) {
    initPromise = (async () => {
      const db = initDb();
      // Bot registration never blocks a request; failures are non-fatal
      // and retried on the next cold start.
      setupTelegram().catch(() => {});
      await db;
      initDone = true;
    })();
    // Allow the next request to retry if init (e.g. DB) failed.
    initPromise.catch(() => { initPromise = null; initDone = false; });
  }
  return initPromise;
}

const waitUpTo = (promise, ms) => Promise.race([
  promise.then(() => true, () => false),
  new Promise((r) => { const t = setTimeout(() => r(false), ms); if (t.unref) t.unref(); }),
]);

module.exports = async (req, res) => {
  const p = String(req.url || '').split('?')[0];
  const init = ensureInit();
  if (!initDone && process.env.DATABASE_URL) {
    if (p === '/telegram/webhook' || p === '/api/config' || p === '/api/maintenance/status') {
      // /start only needs the maintenance flag: give init a brief chance,
      // then fail open (env-forced maintenance still applies) instead of
      // making the user wait for a cold database.
      await waitUpTo(init, 1500);
    } else if (p.startsWith('/api/') && p !== '/api/health') {
      // Data routes must not silently fall back to in-memory storage, so
      // they wait for init — but bounded, with an honest retry response.
      const ready = await waitUpTo(init, 10000);
      if (!ready) {
        if (!res.headersSent) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '2' });
          res.end(JSON.stringify({ error: 'server warming up, please retry' }));
        }
        return;
      }
    }
    // Health, home and static files are served immediately, cold or not.
  }
  return handler(req, res);
};
