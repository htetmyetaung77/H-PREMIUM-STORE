'use strict';
process.env.ALLOW_DEV_AUTH = 'true';
process.env.ADMIN_TELEGRAM_IDS = '8927464164';
process.env.PORT = '0';
delete process.env.DATABASE_URL; delete process.env.BOT_TOKEN; delete process.env.FREEMODEL_KEY; delete process.env.FREEMODEL_WORKFLOW_KEY; delete process.env.FEELING_BOOST_API_KEY;
process.env.TELEGRAM_WEBHOOK_SECRET = 'test-webhook-secret';
const assert = require('assert');
const { start, PLANS, PAYMENTS, validateTelegramWidget, adminOrderNotification, buyerOrderNotification, botReplyFor, BOT_DESCRIPTION, BOT_SHORT_DESCRIPTION, pgConnectionString, notifyFreemodelWorkflow, FREEMODEL_WORKFLOW_URL, placeSmmOrder, smmEnabled, publicPlan } = require('../server');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
(async () => {
  let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('ok', m); };
  ok(pgConnectionString('postgres://u:p@host/db?sslmode=require') === 'postgres://u:p@host/db', 'pgConnectionString strips sslmode (pg SSL warning)');
  ok(pgConnectionString('postgres://u:p@host/db?sslmode=require&channel_binding=require') === 'postgres://u:p@host/db?channel_binding=require', 'pgConnectionString keeps other params');
  const EXPECTED = { 'premium-mmk-3m': 72000, 'premium-mmk-6m': 92000, 'premium-mmk-1y': 172000,
    'gift-3m': 66000, 'gift-6m': 88000, 'gift-1y': 165000,
    'stars-50': 4200, 'stars-100': 8400, 'gemini-pro-6m': 20000, 'alight-motion-1y': 5000,
    'express-vpn': 3000, 'jp-outline': 4500, 'sg-outline': 5500,
    'mlbb-weekly-pass': 7500, 'mlbb-twilight-pass': 35000, 'mlbb-dia-11': 1200, 'mlbb-dia-22': 2000,
    'mlbb-dia-56': 4800, 'mlbb-dia-86': 6100, 'mlbb-dia-112': 8900, 'mlbb-dia-172': 12100,
    'mlbb-dia-257': 17550, 'mlbb-dia-275': 18700, 'mlbb-dia-343': 24200, 'mlbb-dia-429': 29700, 'mlbb-dia-514': 32000, 'mlbb-dia-565': 38000,
    'mlbb-dia-600': 41300, 'mlbb-dia-706': 47900, 'mlbb-dia-878': 59400, 'mlbb-dia-963': 65500,
    'mlbb-dia-1049': 71500, 'mlbb-dia-1135': 77000, 'mlbb-dia-1412': 95200, 'mlbb-dia-1584': 107300, 'mlbb-dia-1756': 118800, 'mlbb-dia-2195': 141900,
    'mlbb-dia-3245': 214500, 'mlbb-dia-3688': 239800, 'mlbb-dia-5532': 291000, 'mlbb-dia-9288': 485000,
    'mlbb-double-50': 4000, 'mlbb-double-150': 10000, 'mlbb-double-250': 18350, 'mlbb-double-500': 38400,
    'pubg-uc-1800': 115000, 'pubg-uc-3850': 230000, 'pubg-uc-8100': 450000,
    'smm-tg-views-10k': 500, 'smm-tg-views-50k': 2000, 'smm-tg-reactions-1k': 500, 'smm-tg-reactions-5k': 2000,
    'smm-tg-members-1k': 2500, 'smm-tg-members-5k': 12000, 'smm-fb-followers-1k': 3000, 'smm-fb-followers-5k': 13000,
    'smm-tt-views-10k': 2000, 'smm-tt-views-50k': 9000, 'smm-tt-likes-1k': 4000, 'smm-tt-likes-5k': 20000 };
  ok(PLANS.length === 60 && PLANS.every(x => EXPECTED[x.id] === x.price), 'catalog 60 products exact prices incl mlbb + pubg + smm');
  ok(PLANS.filter(x => x.type === 'mlbb').length === 32, '32 mlbb products weekly/twilight/diamonds/double');
  ok(!PLANS.some(x => /account|acc\b/i.test(x.id + x.labelEn)), 'no telegram account selling products');
  ok(!PLANS.some(x => /usdt|paypal|crypto|\bton\b|\bgram\b/i.test(x.id + x.labelEn + x.type)), 'no crypto/usdt/paypal/ton exchange products');
  ok(new Set(PLANS.map(x => x.type)).size === 8, '8 categories incl mlbb + pubg + smm');
  ok(PLANS.filter(x => x.type === 'pubg').length === 3, '3 pubg uc products');
  ok(PAYMENTS[0].number === '09420236393' && PAYMENTS[1].accountName === 'Htet Myat Aung', 'payment accounts exact');
  // Freemodel workflow webhook: payload / skip / error paths (fake fetch only)
  {
    let calls = 0;
    const fakeFetch = async () => { calls++; return { ok: true, status: 200 }; };
    const skipped = await notifyFreemodelWorkflow({ username: 'buyer1', phone: '09123456789' }, {}, { fetch: fakeFetch });
    ok(skipped.skipped === true && calls === 0, 'freemodel webhook skipped silently when key unset');
    const badKey = await notifyFreemodelWorkflow({ username: 'buyer1' }, {}, { key: 'curl -H Bearer YOUR_KEY', fetch: fakeFetch });
    ok(badKey.skipped === true && calls === 0, 'freemodel webhook skipped when key value is not a bare key');
    let seen = null;
    const capture = async (url, opts) => { seen = { url, opts }; return { ok: true, status: 200 }; };
    const sent = await notifyFreemodelWorkflow({ username: 'buyer1', phone: '09123456789' }, { first_name: 'Buyer One' }, { key: 'test-key', fetch: capture });
    ok(sent.ok === true && seen.url === FREEMODEL_WORKFLOW_URL && seen.opts.method === 'POST'
      && seen.opts.headers.Authorization === 'Bearer test-key'
      && JSON.parse(seen.opts.body).name === 'Buyer One' && JSON.parse(seen.opts.body).phone === '09123456789',
      'freemodel webhook payload name+phone with bearer key');
    await notifyFreemodelWorkflow({ username: 'buyer2', phone: null }, {}, { key: 'test-key', fetch: capture });
    const noPhone = JSON.parse(seen.opts.body);
    ok(noPhone.name === 'buyer2' && !('phone' in noPhone), 'freemodel webhook omits phone when order has none');
    const httpFail = await notifyFreemodelWorkflow({ username: 'b' }, {}, { key: 'k', fetch: async () => ({ ok: false, status: 500 }) });
    ok(httpFail.ok === false && httpFail.status === 500, 'freemodel webhook HTTP error swallowed');
    const netFail = await notifyFreemodelWorkflow({ username: 'b' }, {}, { key: 'k', fetch: async () => { throw new Error('down'); } });
    ok(netFail.ok === false, 'freemodel webhook network error swallowed, never throws');
  }
  const server = await start();
  const base = `http://127.0.0.1:${server.address().port}`;
  const j = async (p, opts = {}) => { const r = await fetch(base + p, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } }); return { s: r.status, d: await r.json().catch(() => ({})) }; };
  ok((await j('/api/health')).d.ok, 'health');
  const cfg = await j('/api/config'); ok(cfg.d.storeName === 'H-Premium Store' && cfg.d.plans.length === 60 && cfg.d.noteEn === 'Prices may change', 'config H-Premium new catalog');
  const home = await fetch(base + '/'); ok(home.status === 200 && (await home.text()).includes('H-Premium'), 'index');
  ok(home.headers.get('x-content-type-options') === 'nosniff'
    && home.headers.get('content-security-policy') === "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org"
    && !home.headers.get('x-frame-options'), 'security headers: nosniff + frame-ancestors telegram, no X-Frame-Options');
  ok((await j('/api/orders')).s === 401, 'unauth orders 401');
  const buyer = await j('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '555', username: 'buyer1' }) });
  ok(buyer.d.token && !buyer.d.user.isAdmin, 'buyer login');
  const bh = { Authorization: 'Bearer ' + buyer.d.token };
  ok((await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'premium-mmk-3m', recipient: 'buyer1', paymentMethod: 'kbzpay', screenshot: 'bad' }) })).s === 400, 'bad screenshot 400');
  const ord = await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'gift-3m', recipient: '@buyer1', paymentMethod: 'wavepay', screenshot: PNG }) });
  ok(ord.s === 201 && ord.d.order.status === 'PENDING' && ord.d.order.price === 66000, 'order created');
  const mine = await j('/api/orders', { headers: bh });
  ok(mine.d.orders.length === 1 && !mine.d.orders[0].screenshot, 'my orders no screenshot leak');
  ok((await j('/api/admin/orders', { headers: bh })).s === 403, 'buyer admin 403');
  const admin = await j('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '8927464164', username: 'player00h' }) });
  ok(admin.d.user.isAdmin, 'admin login');
  const ah = { Authorization: 'Bearer ' + admin.d.token };
  const inbox = await j('/api/admin/orders', { headers: ah });
  ok(inbox.d.orders.length === 1 && inbox.d.orders[0].screenshot === PNG && inbox.d.stats.pending === 1, 'admin inbox screenshot');
  ok((await j(`/api/admin/orders/${ord.d.order.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'DELIVERED' }) })).s === 400, 'pending->delivered blocked');
  ok((await j(`/api/admin/orders/${ord.d.order.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'APPROVED' }) })).d.order.status === 'APPROVED', 'approve');
  ok((await j(`/api/admin/orders/${ord.d.order.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'DELIVERED' }) })).d.order.status === 'DELIVERED', 'delivered after approval');
  // web guest checkout (no auth)
  ok(cfg.d.webGuest === false && cfg.d.loginRequired === true, 'config login required, guest checkout closed');
  ok((await j('/api/web/orders', { method: 'POST', body: JSON.stringify({ planId: 'premium-mmk-3m', recipient: 'webbuyer', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) })).s === 401, 'guest checkout blocked 401 login required');
  const guest = await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'premium-mmk-6m', recipient: '@webbuyer', paymentMethod: 'ayapay', screenshot: PNG, phone: '+95 9123456789' }) });
  ok(guest.s === 201 && guest.d.order.status === 'PENDING' && guest.d.order.price === 92000 && /^HP-[0-9A-F]{8}$/.test(guest.d.order.orderCode) && !guest.d.order.screenshot && guest.d.order.phone === undefined, 'logged-in web order created with code, no leak');
  const look = await j('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode.toLowerCase(), phone: '09123456789' }) });
  ok(look.s === 200 && look.d.order.id === guest.d.order.id && !look.d.order.screenshot, 'guest lookup by code+phone');
  ok((await j('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09999999999' }) })).s === 404, 'guest lookup wrong phone 404');
  ok((await j('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code: 'HP-DEADBEEF', phone: '09123456789' }) })).s === 404, 'guest lookup bad code 404');
  ok((await j('/api/admin/orders')).s === 401, 'guest cannot admin');
  const inbox2 = await j('/api/admin/orders', { headers: ah });
  const gInAdmin = inbox2.d.orders.find(o => o.id === guest.d.order.id);
  ok(gInAdmin && gInAdmin.phone === '09123456789' && gInAdmin.screenshot === PNG, 'admin sees order + phone + screenshot');
  ok((await j(`/api/admin/orders/${guest.d.order.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'APPROVED' }) })).d.order.status === 'APPROVED', 'admin approve web order');
  const look2 = await j('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09123456789' }) });
  ok(look2.d.order.status === 'APPROVED', 'guest sees approved status');
  const home2 = await (await fetch(base + '/')).text();
  ok(home2.includes('Web') || home2.includes('og:title'), 'homepage meta');
  const appjs = await (await fetch(base + '/app.js')).text();
  ok(appjs.includes('renderLoginGate') && appjs.includes('tg-login-gate') && appjs.includes('mountLoginWidget') && !appjs.includes("'/api/web/orders', { method: 'POST', body: JSON.stringify(body) }"), 'app.js login gate, no guest checkout');
  ok(appjs.includes('renderHome') && appjs.includes('renderList') && appjs.includes('renderDetail') && appjs.includes('renderCart') && appjs.includes('renderSuccess'), 'wireframe views home/list/detail/cart/confirmation');
  ok(appjs.includes('addToCart') && appjs.includes("localStorage.getItem('cart')"), 'client cart state');
  const css = await (await fetch(base + '/styles.css')).text();
  ok(css.includes('.cats') && css.includes('.checkwrap') && css.includes('#229ed9'), 'wireframe styles categories/check/blue');
  ok(appjs.includes('SHOP NOW') && appjs.includes('BESTSELLER') && appjs.includes('cart-circle') && !/\d\.\d \(/.test(appjs), 'technest style, no fake ratings');
  ok(appjs.includes('stars') && appjs.includes('ai-apps') && appjs.includes('vpn') && appjs.includes('Telegram Premium') && !appjs.includes('mmk-vip') && !appjs.includes('premium-usd') && !appjs.includes('16,000 MMK'), 'telegram premium labels, removed vip/usd categories');
  ok(!PLANS.some(x => ['mmk-vip-first-1m','mmk-vip-renewal-1m','rp-no-login','rp-login','premium-mmk-1m','premium-usd-1m'].includes(x.id)), 'removed 1-month/login premium plans absent');
  ok(PLANS.filter(x => x.type === 'premium-mmk' || x.type === 'gift').every(x => x.labelMy.includes('Telegram Premium') && x.labelEn.includes('Telegram Premium')), 'premium labels say Telegram Premium');
  ok(css.includes('#bottomnav button.center') && css.includes('.promo'), 'raised center shop + promo banner');
  ok(css.includes('#bottomnav button.center{position:absolute!important;left:50%!important') && css.includes('transform:translateX(-50%)!important;width:20%!important') && css.includes('#bottomnav button:nth-child(4){grid-column:4}') && css.includes('#bottomnav button:nth-child(5){grid-column:5}'), 'shop button dead-center of nav (absolute 50%), middle column reserved');
  ok(appjs.includes("['list', '🛍️', t('shop')], ['orders'") && appjs.includes("['shop', '🛍️', t('shop')], ['cart'"), 'shop is middle (3rd of 5) tab for admin and non-admin');
  ok(css.includes('#bottomnav button{flex:1 1 0;min-width:0') && css.includes('#bottomnav{left:12px;right:12px') && css.includes('#bottomnav button .lbl') && appjs.includes('class="lbl"'), 'bottom nav 5 tabs equal-flex, no mobile overflow');
  ok(css.includes('linear-gradient(180deg,#020b18') && css.includes('#0a3d75') && css.includes('.card,.panel'), 'blue + dark navy gradient bg, white cards');
  ok(appjs.includes('အခြား service များ အတွက် @player00h ကို ဆက်သွယ်ပါ') && appjs.includes('https://t.me/player00h'), 'contact banner other services');
  ok(appjs.includes('အခြား Service များ') && appjs.includes('other-services') && appjs.includes('CONTACT_SERVICES'), 'other services category section');
  ok(['USDT အဝယ်','PayPal အဝယ်','TON (GRAM) အဝယ်','Telegram Stars အဝယ်','Telegram Account'].every(x => appjs.includes(x)), 'contact-only service names listed');
  const contactBlock = appjs.slice(appjs.indexOf('const CONTACT_SERVICES'), appjs.indexOf('function contactServicesSection'));
  ok(appjs.includes('CONTACT ONLY') && appjs.includes('ဆက်သွယ်ရန်') && !/price|addToCart|MMK/.test(contactBlock), 'contact-only cards: contact button, no price/cart');
  ok(css.includes('.contact-card') && css.includes('.contact-btn'), 'contact-only card styles');
  // real reviews: delivered only, admin approval, no fake data
  const rev0 = await j('/api/reviews');
  ok(rev0.s === 200 && rev0.d.summary.count === 0 && rev0.d.summary.average === null && rev0.d.reviews.length === 0, 'reviews empty state, no fake reviews');
  const rev1 = await j('/api/reviews', { method: 'POST', headers: bh, body: JSON.stringify({ orderId: ord.d.order.id, rating: 5, text: 'Premium မြန်မြန်ရပါတယ်၊ စိတ်ချရပါတယ်' }) });
  ok(rev1.s === 201 && rev1.d.review.status === 'PENDING', 'delivered buyer submits review pending');
  ok((await j('/api/reviews', { method: 'POST', headers: bh, body: JSON.stringify({ orderId: ord.d.order.id, rating: 4, text: 'again' }) })).s === 409, 'duplicate review per order 409');
  ok((await j('/api/reviews')).d.reviews.length === 0, 'pending review not public');
  const other = await j('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '777', username: 'other1' }) });
  const oh = { Authorization: 'Bearer ' + other.d.token };
  ok((await j('/api/reviews', { method: 'POST', headers: oh, body: JSON.stringify({ orderId: ord.d.order.id, rating: 5, text: 'not mine' }) })).s === 404, 'cannot review another user order');
  ok((await j('/api/reviews')).s === 200 && (await j('/api/admin/reviews', { headers: bh })).s === 403, 'buyer cannot admin reviews');
  const admRev = await j('/api/admin/reviews', { headers: ah });
  ok(admRev.d.reviews.length === 1 && admRev.d.stats.pending === 1, 'admin sees pending review');
  ok((await j(`/api/admin/reviews/${rev1.d.review.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'APPROVED' }) })).d.review.status === 'APPROVED', 'admin approves review');
  const revPub = await j('/api/reviews');
  ok(revPub.d.reviews.length === 1 && revPub.d.summary.count === 1 && revPub.d.summary.average === 5 && revPub.d.reviews[0].displayName === '@buyer1' && !revPub.d.reviews[0].phone, 'approved review public with average, no phone leak');
  const revPlan = await j('/api/reviews?planId=gift-3m');
  ok(revPlan.d.summary.count === 1 && (await j('/api/reviews?planId=stars-50')).d.summary.count === 0, 'plan reviews filter');
  const mineRev = await j('/api/orders', { headers: bh });
  ok(mineRev.d.orders.find(o => o.id === ord.d.order.id).review.status === 'APPROVED', 'my order carries review state');
  // guest review: guest order currently APPROVED, not delivered -> 403; wrong phone -> 404
  ok((await j('/api/web/reviews', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09123456789', rating: 5, text: 'great service' }) })).s === 403, 'guest non-delivered review 403');
  ok((await j(`/api/admin/orders/${guest.d.order.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'DELIVERED' }) })).d.order.status === 'DELIVERED', 'admin delivers guest order');
  ok((await j('/api/web/reviews', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09999999999', rating: 5, text: 'great service' }) })).s === 404, 'guest review wrong phone 404');
  ok((await j('/api/web/reviews', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09123456789', rating: 9, text: 'great service' }) })).s === 400, 'invalid rating 400');
  const grev = await j('/api/web/reviews', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09123456789', rating: 4, text: 'ဝန်ဆောင်မှု ကောင်းပါတယ်' }) });
  ok(grev.s === 201 && grev.d.review.status === 'PENDING', 'guest delivered review pending');
  const lookRev = await j('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code: guest.d.order.orderCode, phone: '09123456789' }) });
  ok(lookRev.d.order.review && lookRev.d.order.review.rating === 4, 'guest lookup carries review state');
  ok((await j(`/api/admin/reviews/${grev.d.review.id}/status`, { method: 'POST', headers: ah, body: JSON.stringify({ status: 'REJECTED' }) })).d.review.status === 'REJECTED', 'admin rejects review');
  const revPub2 = await j('/api/reviews');
  ok(revPub2.d.reviews.length === 1 && revPub2.d.summary.average === 5, 'rejected review stays hidden');
  ok(appjs.includes('reviewsSection') && appjs.includes('submitReview') && appjs.includes('adminReviews') && appjs.includes('/api/web/reviews'), 'review UI home/detail/order/admin');
  ok(css.includes('.review-card') && css.includes('.rating-pick'), 'review styles');
  // about / pricing notice: Burmese + English, home section + footer link
  ok(appjs.includes('ကျွန်တော်တို့ ဆိုင်အကြောင်း / About Our Store') && appjs.includes('aboutSection()') && appjs.includes('id="about-store"'), 'about notice title + home section');
  ok(appjs.includes('resale ဆိုင် မဟုတ်ပါ') && appjs.includes('resale ဈေးနှုန်းများ မပေးနိုင်ပါ') && appjs.includes('အခြားဆိုင်များကို လွတ်လပ်စွာ ကြည့်ရှုနိုင်ပါသည်'), 'about notice Burmese text');
  ok(appjs.includes('not a resale shop') && appjs.includes('small, trusted clientele') && appjs.includes('please feel free to look elsewhere'), 'about notice English polite text');
  ok(appjs.includes('goAbout') && (appjs.match(/About Our Store/g) || []).length >= 3, 'about footer links');
  ok(css.includes('.about-card') && css.includes('.about-store'), 'about notice styles');
  // MLBB order: ID + Server ID recipient, username rejected
  ok((await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'mlbb-weekly-pass', recipient: '@webbuyer', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) })).s === 400, 'mlbb username recipient 400');
  ok((await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'mlbb-dia-11', recipient: '12345678', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) })).s === 400, 'mlbb missing server id 400');
  const mlbb = await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'mlbb-dia-706', recipient: '12345678 (1234)', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) });
  ok(mlbb.s === 201 && mlbb.d.order.price === 47900 && mlbb.d.order.recipient === '12345678 (1234)', 'mlbb order with ID+Server');
  const mlbb2 = await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'mlbb-double-500', recipient: '87654321 4321', paymentMethod: 'wavepay', screenshot: PNG }) });
  ok(mlbb2.s === 201 && mlbb2.d.order.price === 38400 && mlbb2.d.order.recipient === '87654321 (4321)', 'mlbb telegram order normalized ID (Server)');
  ok(appjs.includes('mlbb') && appjs.includes('MLBB Diamonds') && appjs.includes('mlbb-id') && appjs.includes('MLBB ID + Server ID'), 'mlbb category + ID field UI');
  // PUBG UC order: numeric Player ID recipient, username rejected
  ok((await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'pubg-uc-1800', recipient: '@webbuyer', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) })).s === 400, 'pubg username recipient 400');
  const pubg = await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'pubg-uc-1800', recipient: '5123456789', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) });
  ok(pubg.s === 201 && pubg.d.order.price === 115000 && pubg.d.order.recipient === '5123456789', 'pubg order with numeric Player ID');
  ok(appjs.includes('pubg') && appjs.includes('PUBG UC') && appjs.includes('pubg-id') && appjs.includes('PUBG Player ID'), 'pubg category + Player ID field UI');
  // VPN redirected to Ayan Tan Data Store: order rejected server-side + UI notice/link
  const vpnOrder = await j('/api/orders', { method: 'POST', headers: bh, body: JSON.stringify({ planId: 'express-vpn', recipient: '@webbuyer', paymentMethod: 'kbzpay', screenshot: PNG, phone: '09123456789' }) });
  ok(vpnOrder.s === 400 && String(vpnOrder.d.error || '').includes('@AyanTanStoreBot'), 'vpn order rejected, directed to @AyanTanStoreBot');
  ok(appjs.includes('https://t.me/AyanTanStoreBot') && appjs.includes('vpnNotice') && appjs.includes('အရမ်းတန် Data စတိုး'), 'vpn redirect UI notice + link');
  // Game top-up first on home: UC + Dia price lists before categories/premium
  ok(appjs.includes('gameTopUpSection()') && appjs.includes('game-first') && appjs.includes('PUBG UC ဈေးနှုန်း') && appjs.includes('MLBB Diamond ဈေးနှုန်း'), 'game top-up price lists on home');
  ok(appjs.indexOf('${gameTopUpSection()}') < appjs.indexOf("${t('categories')}"), 'game prices before categories on home');
  ok(css.includes('.price-panel') && css.includes('.price-row-item') && css.includes('#0d0d0f') && css.includes('#c9a24b'), 'charcoal+gold game-first styles');
  // FAQ + guide + always open (no promo code)
  ok(cfg.d.alwaysOpen === true && cfg.d.storeStatus === 'ALWAYS_OPEN', 'config always open');
  ok(appjs.includes('မေးလေ့ရှိသော မေးခွန်းများ (FAQ)') && appjs.includes('faqSection()') && appjs.includes('FAQ_ITEMS'), 'faq section burmese');
  ok(appjs.includes('ဘယ်လိုဝယ်ရမလဲ?') && appjs.includes('ဆိုင်ဖွင့်ချိန် ဘယ်အချိန်လဲ?') && appjs.includes('MLBB ID') && appjs.includes('Order Code'), 'faq content buy/hours/mlbb/track');
  ok(appjs.includes('ဝယ်ယူနည်း အဆင့်ဆင့်') && appjs.includes('guideSection()') && appjs.includes('guide-step'), 'how-to-buy guide');
  ok(appjs.includes('ဆိုင်အမြဲဖွင့်ပါသည်') && appjs.includes('Always Open') && appjs.includes('alwaysOpenBanner()'), 'always open banner');
  ok(css.includes('.always-open') && css.includes('.open-dot') && css.includes('.faq-item') && css.includes('.guide-step'), 'faq/guide/always-open styles');
  ok(!/promo\s*code|promocode/i.test(appjs), 'no promo code');
  // improved notifications: admin details + buyer burmese status
  const admMsg = adminOrderNotification(
    { orderCode:'HP-TEST1234', recipient:'12345678 (1234)', source:'web', createdAt:new Date().toISOString() },
    PLANS.find(x=>x.id==='mlbb-dia-706'), PAYMENTS[0], '📞 Phone: 09123456789');
  ok(admMsg.includes('HP-TEST1234') && admMsg.includes('47,900 MMK') && admMsg.includes('KBZPay') && admMsg.includes('🎮 12345678 (1234)') && admMsg.includes('09123456789') && admMsg.includes('Web (guest)') && admMsg.includes('Yangon') && admMsg.includes('screenshot'), 'admin notification details+quick info');
  const buyPend = buyerOrderNotification({ orderCode:'HP-TEST1234', planLabel:'Premium MMK 1 month', price:20000 }, 'PENDING');
  const buyDel = buyerOrderNotification({ orderCode:'HP-TEST1234', planLabel:'Premium MMK 1 month', price:20000 }, 'DELIVERED');
  const buyRej = buyerOrderNotification({ orderCode:'HP-TEST1234', planLabel:'Premium MMK 1 month', price:20000 }, 'REJECTED', 'screenshot unclear');
  ok(buyPend.includes('စစ်ဆေးနေပါသည်') && buyPend.includes('HP-TEST1234') && buyPend.includes('20,000 MMK'), 'buyer pending notification burmese');
  ok(buyDel.includes('ပို့ပေးပြီးပါပြီ') && buyDel.includes('Review'), 'buyer delivered notification + review prompt');
  ok(buyRej.includes('@player00h') && buyRej.includes('screenshot unclear'), 'buyer rejected notification + note + contact');
  // PWA: installable Android app
  const maniRes = await fetch(base + '/manifest.json');
  const mani = await maniRes.json();
  ok(maniRes.status === 200 && (maniRes.headers.get('content-type') || '').includes('manifest'), 'manifest served manifest+json');
  ok(mani.name.includes('H-Premium') && mani.short_name === 'H-Premium' && mani.display === 'standalone' && mani.start_url === '/' && mani.theme_color && mani.background_color, 'manifest name/display/colors');
  ok(mani.icons.some(i => i.sizes === '192x192') && mani.icons.some(i => i.sizes === '512x512' && i.purpose === 'any') && mani.icons.some(i => i.purpose === 'maskable'), 'manifest icons 192/512/maskable');
  for (const icon of mani.icons) { const r = await fetch(base + icon.src); ok(r.status === 200 && (r.headers.get('content-type') || '').includes('image/png'), 'icon served ' + icon.src); }
  const sw = await (await fetch(base + '/sw.js')).text();
  ok(sw.includes("addEventListener('install'") && sw.includes("addEventListener('fetch'") && sw.includes("startsWith('/api/')") && sw.includes('caches.open'), 'service worker offline shell, api network-only');
  const idx = await (await fetch(base + '/')).text();
  ok(idx.includes('rel="manifest"') && idx.includes('apple-touch-icon') && idx.includes('mobile-web-app-capable'), 'index manifest + apple icon links');
  ok(appjs.includes('beforeinstallprompt') && appjs.includes('installApp') && appjs.includes('installbtn') && appjs.includes("serviceWorker.register('/sw.js')"), 'install prompt button + sw register');
  ok(css.includes('.installbtn'), 'install button style');
  const fs = require('fs'); const path = require('path');
  ok(mani.icons.every(i => { const b = Buffer.from(fs.readFileSync(path.join(__dirname, '..', 'public', i.src + '.b64'), 'utf8').trim(), 'base64'); return b[0] === 0x89 && b[1] === 0x50; }), 'icons stored base64 png in git');
  // dark / night mode + hero star + single green dot
  ok(appjs.includes('toggleTheme') && appjs.includes("localStorage.setItem('hp-theme'") && appjs.includes('🌙') && appjs.includes('☀️'), 'dark mode toggle in header persisted');
  ok(idx.includes('prefers-color-scheme: dark') && idx.includes("localStorage.getItem('hp-theme')") && idx.includes('dataset.theme'), 'theme default from system preference, no flash');
  ok(css.includes('html[data-theme="dark"] .card') && css.includes('html[data-theme="dark"] #bottomnav') && css.includes('html[data-theme="dark"] .searchbar'), 'dark theme cards/nav/search');
  ok(css.includes('left:50%!important') && css.includes('translateX(-50%)!important'), 'bottom nav shop dead-center preserved');
  ok(css.includes('.hero .bigstar{font-size:52px') && css.includes('.hero h1{font-size:27px;max-width:calc(100% - 58px)}'), 'hero star does not overlap headline mobile');
  ok(!appjs.includes('🟢 ဆိုင်အမြဲဖွင့်ပါသည်') && !appjs.includes('🟢 Always Open') && appjs.includes('open-dot'), 'always open single green dot');
  // telegram login widget
  ok(cfg.d.telegramLoginBot === 'h_premiumstorebot' && cfg.d.telegramLoginDomain === 'h-premium-store.vercel.app', 'config telegram login bot+domain');
  ok(appjs.includes('telegram-widget.js') && appjs.includes('data-telegram-login') && appjs.includes('onTelegramAuth') && appjs.includes('/api/auth/telegram-widget') && appjs.includes('window.logout'), 'telegram login widget + logout UI');
  ok(idx.includes('id="authbar"'), 'auth bar mount');
  ok(appjs.includes('Telegram နဲ့ အရင် Login ဝင်ပါ') && appjs.includes("if (!me) { $('#app').innerHTML = renderLoginGate()") && appjs.includes('retryLogin'), 'login gate screen before store, miniapp retry');
  ok(css.includes('.login-gate') && css.includes('.gate-widget'), 'login gate styles');
  ok(idx.includes('styles.css?v=13') && idx.includes('app.js?v=13'), 'cache bust v13');
  const crypto2 = require('crypto');
  const fakeToken = '123456:fake-test-token';
  const wuser = { id: 424242, first_name: 'Test', username: 'testuser', auth_date: Math.floor(Date.now() / 1000) };
  const checkStr = Object.keys(wuser).sort().map(k => k + '=' + wuser[k]).join('\n');
  wuser.hash = crypto2.createHmac('sha256', crypto2.createHash('sha256').update(fakeToken).digest()).update(checkStr).digest('hex');
  const wv = validateTelegramWidget(wuser, fakeToken);
  ok(wv && wv.id === '424242' && wv.username === 'testuser', 'widget hash verification valid');
  ok(validateTelegramWidget({ ...wuser, username: 'hacker' }, fakeToken) === null, 'widget tampered data rejected');
  ok(validateTelegramWidget({ ...wuser, auth_date: Math.floor(Date.now() / 1000) - 90000 }, fakeToken) === null, 'widget stale auth rejected');
  ok((await j('/api/auth/telegram-widget', { method: 'POST', body: JSON.stringify({ user: wuser }) })).s === 401, 'widget endpoint rejects when bot token unset/invalid');
  // maintenance mode: default off, admin toggle, regular blocked, admin bypass
  ok(cfg.d.maintenance && cfg.d.maintenance.enabled === false, 'maintenance default OFF in config');
  ok((await j('/api/maintenance/status')).d.maintenance.enabled === false, 'maintenance status public off');
  ok((await j('/api/admin/maintenance', { method: 'POST', headers: bh, body: JSON.stringify({ enabled: true }) })).s === 403, 'buyer cannot toggle maintenance');
  const maintOn = await j('/api/admin/maintenance', { method: 'POST', headers: ah, body: JSON.stringify({ enabled: true, messageMy: 'ခဏစောင့်ပါ', messageEn: 'Back soon' }) });
  ok(maintOn.d.maintenance.enabled === true && maintOn.d.maintenance.messageEn === 'Back soon', 'admin turns maintenance ON with messages');
  ok((await j('/api/config')).d.maintenance.enabled === true, 'config reflects maintenance ON');
  const fresh = await j('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '999001', username: 'fresh1' }) });
  const fh = { Authorization: 'Bearer ' + fresh.d.token };
  const blocked = await j('/api/orders', { method: 'POST', headers: fh, body: JSON.stringify({ planId: 'premium-mmk-3m', recipient: 'fresh1', paymentMethod: 'kbzpay', screenshot: PNG }) });
  ok(blocked.s === 503 && blocked.d.error === 'maintenance', 'regular user order blocked 503 during maintenance');
  ok((await j('/api/orders', { method: 'POST', headers: ah, body: JSON.stringify({ planId: 'premium-mmk-3m', recipient: 'player00h', paymentMethod: 'kbzpay', screenshot: PNG }) })).s === 201, 'admin bypasses maintenance order guard');
  ok(appjs.includes('renderMaintenance') && appjs.includes('toggleMaintenance') && appjs.includes('maint-panel') && appjs.includes('!me.isAdmin'), 'maintenance screen + admin toggle UI');
  ok((await j('/api/admin/maintenance', { method: 'POST', headers: ah, body: JSON.stringify({ enabled: false }) })).d.maintenance.enabled === false, 'admin turns maintenance OFF');
  ok((await j('/api/orders', { method: 'POST', headers: fh, body: JSON.stringify({ planId: 'premium-mmk-3m', recipient: 'fresh1', paymentMethod: 'kbzpay', screenshot: PNG }) })).s === 201, 'regular order works after maintenance OFF');
  ok((await j('/telegram/webhook', { method: 'POST', body: JSON.stringify({ message: { chat: { id: 1 }, text: '/start' } }) })).s === 401, 'webhook fail-closed without secret header (QA-36)');
  ok((await j('/telegram/webhook', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 'wrong' }, body: JSON.stringify({ message: { chat: { id: 1 }, text: '/start' } }) })).s === 401, 'webhook rejects wrong secret (QA-36)');
  ok((await j('/telegram/webhook', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 'test-webhook-secret' }, body: JSON.stringify({ message: { chat: { id: 1 }, text: '/start' } }) })).s === 200, 'webhook ok with correct secret');
  ok(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'vercel.json'), 'utf8')).functions['api/index.js'].regions.join() === 'sin1', 'vercel function region pinned sin1 (QA-36)');
  // 2026-12-20 proactive audit regressions
  const upd = t => ({ message: { chat: { id: 7 }, from: { id: 7 }, text: t } });
  ok(botReplyFor(upd('/start'), { enabled: false }, false).text.includes('H-Premium Store'), 'bot /start welcome');
  ok(botReplyFor(upd('/start ref123'), { enabled: false }, false) !== null, 'bot /start payload handled');
  ok(botReplyFor(upd('/start@h_premiumstorebot'), { enabled: false }, false) !== null, 'bot /start@bot handled');
  ok(botReplyFor(upd('hello'), { enabled: false }, false).text.includes('@player00h'), 'bot fallback reply for plain text');
  ok(botReplyFor(upd('/unknown'), { enabled: false }, false) === null, 'bot silent on unknown command');
  ok(botReplyFor(upd('/start'), { enabled: true, messageMy: 'ခဏစောင့်ပါ', messageEn: 'Back soon' }, false).text.includes('Back soon'), 'bot /start maintenance notice');
  ok(botReplyFor(upd('/start'), { enabled: true, messageMy: 'x', messageEn: 'Back soon' }, true).text.includes('Welcome'), 'bot admin bypasses maintenance notice');
  ok(BOT_DESCRIPTION.includes('MLBB') && BOT_DESCRIPTION.includes('Stars') && BOT_DESCRIPTION.includes('PUBG UC') && BOT_DESCRIPTION.includes('Telegram Premium') && !/\d{4,}/.test(BOT_DESCRIPTION), 'bot description current catalog, no prices');
  ok(BOT_SHORT_DESCRIPTION.includes('MLBB') && BOT_SHORT_DESCRIPTION.length <= 120, 'bot short description current');
  ok(!appjs.includes('Web orders also need a phone number') && !appjs.includes('tracked with your order code and phone number'), 'faq/guide no outdated guest checkout');
  // Golden Icon premium emoji untouched by the cold-start fix
  const startReply = botReplyFor(upd('/start'), { enabled: false }, false);
  ok(startReply.text.includes('emoji-id="5242734542342595995"') && startReply.text.includes('emoji-id="5242390476807479264"') && startReply.text.includes('emoji-id="5242722640988219255"'), 'golden icon premium emoji ids in /start welcome');
  // cold-start: Vercel entry serves health/home without waiting for init
  const apiEntry = require('../api/index');
  const mockRes = () => { const r = { headersSent: false, status: 0, body: '', setHeader() {}, writeHead(c) { r.status = c; r.headersSent = true; }, end(b) { r.body = b ? String(b) : ''; } }; return r; };
  const t0 = Date.now();
  const hRes = mockRes();
  await apiEntry({ url: '/api/health', method: 'GET', headers: {} }, hRes);
  ok(hRes.status === 200 && JSON.parse(hRes.body).ok === true && Date.now() - t0 < 1500, 'api entry health immediate, no init wait');
  const homeRes = mockRes();
  await apiEntry({ url: '/', method: 'GET', headers: {} }, homeRes);
  ok(homeRes.status === 200 && homeRes.body.includes('H-Premium'), 'api entry home immediate, no init wait');
  // SMM reseller: disabled without env key, cost hidden, provider placement
  ok(smmEnabled() === false && cfg.d.smm.enabled === false && cfg.d.smm.noticeMy.includes('SMM'), 'smm disabled + notice when env key missing');
  ok(cfg.d.plans.filter(x => x.type === 'smm').length === 12 && cfg.d.plans.every(x => !('smmCostRate' in x) && !('smmService' in x)), 'smm 12 packs in config, cost/service hidden');
  ok(PLANS.filter(x => x.type === 'smm').every(x => x.price >= x.smmCostRate * x.smmQuantity / 1000 * 1.5), 'smm markup at least +50% over cost');
  ok(publicPlan(PLANS.find(x => x.id === 'smm-tg-views-10k')).smmQuantity === 10000, 'publicPlan keeps quantity, strips internals');
  const smmBlocked = await j('/api/orders', { method: 'POST', headers: fh, body: JSON.stringify({ planId: 'smm-tg-views-10k', recipient: 'https://t.me/channel/123', paymentMethod: 'kbzpay', screenshot: PNG }) });
  ok(smmBlocked.s === 503 && smmBlocked.d.smmDisabled === true, 'smm order blocked 503 while key missing');
  ok(appjs.includes("'smm'") && appjs.includes('smm-link') && appjs.includes('smmNotice') && appjs.includes('Fake engagement'), 'smm category/link field/disabled notice/warning UI');
  {
    let seen = null;
    const fakeOk = async (url, opts) => { seen = { url, opts }; return { ok: true, status: 200, json: async () => ({ order: 23501 }) }; };
    const placed = await placeSmmOrder({ id: 'ord_test1', planId: 'smm-tg-members-1k', recipient: 'https://t.me/mychannel' }, { key: 'test-key', fetch: fakeOk });
    const form = new URLSearchParams(seen.opts.body);
    ok(placed.ok && placed.providerOrderId === '23501' && seen.url === 'https://feelingstore.asia/api/v2'
      && form.get('action') === 'add' && form.get('service') === '556' && form.get('quantity') === '1000'
      && form.get('link') === 'https://t.me/mychannel' && form.get('request_id') === 'ord_test1',
      'smm provider order payload service/link/quantity/request_id');
    const noKey = await placeSmmOrder({ id: 'ord_test2', planId: 'smm-tg-views-10k', recipient: 'https://t.me/c/1' }, { key: '', fetch: fakeOk });
    ok(noKey.ok === false && noKey.error.includes('FEELING_BOOST_API_KEY'), 'smm placement fails clearly without key');
    const balFail = await placeSmmOrder({ id: 'ord_test3', planId: 'smm-tt-likes-1k', recipient: 'https://tiktok.com/@x/video/1' },
      { key: 'k', fetch: async () => ({ ok: true, status: 200, json: async () => ({ error: 'Insufficient balance' }) }) });
    ok(balFail.ok === false && balFail.error === 'Insufficient balance', 'smm provider error surfaced, never throws');
    const already = await placeSmmOrder({ id: 'ord_test4', planId: 'smm-tg-views-10k', recipient: 'x', providerOrderId: '999' }, { key: 'k', fetch: async () => { throw new Error('must not call'); } });
    ok(already.ok && already.already === true, 'smm placement idempotent when provider order exists');
  }
  server.close();
  console.log(`\nALL ${n} TESTS PASSED`);
})().catch(e => { console.error(e); process.exit(1); });
