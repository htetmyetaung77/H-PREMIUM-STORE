'use strict';
const tg = window.Telegram && window.Telegram.WebApp;
const inTelegram = !!(tg && tg.initData);
if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor('#070b1d'); tg.setBackgroundColor('#070b1d'); } catch (e) {} }
let lang = localStorage.getItem('lang') || 'my';
let token = sessionStorage.getItem('token') || '';
let me = null, config = null, view = 'home', tab = 'premium', selectedPlan = null, screenshot = '', payMethod = 'kbzpay', lastOrder = null, submitting = false;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = {
  my: {
    sub: 'Telegram Premium ကို မြန်မာငွေပေးချေမှုဖြင့် စိတ်ချစွာ၊ မြန်ဆန်စွာ ဝယ်ယူနိုင်ပါပြီ။ Boost အပြည့်ပါပြီး အာမခံချက်လည်း ရှိပါတယ်။',
    premium: '⭐ Premium', gift: '🎁 Gift Link', buy: 'ဝယ်ယူမယ်', home: 'ပင်မ', orders: 'အော်ဒါများ', admin: 'Admin',
    plans: 'ဈေးနှုန်းများ', plansSub: 'ကိုယ်နဲ့ ကိုက်ညီတဲ့ Plan ကို ရွေးချယ်ပါ',
    popular: '🔥 အရောင်းရဆုံး', best: '💎 အတန်ဆုံး', perMonth: 'တစ်လ', save: 'သက်သာ',
    f1: 'Boost အပြည့်ပါ', f2: 'အာမခံပါသည်', f3: 'မြန်ဆန်စွာ ပို့ပေးသည်',
    how: 'ဘယ်လိုဝယ်ရမလဲ?', howSub: 'အဆင့် ၃ ဆင့်တည်းနဲ့ ပြီးပါပြီ',
    s1t: 'Plan ရွေးပါ', s1p: 'ကိုယ်လိုချင်တဲ့ Premium သက်တမ်းကို ရွေးချယ်ပါ။',
    s2t: 'ငွေလွှဲပါ', s2p: 'KBZPay / WavePay / AYA Pay နဲ့ လွှဲပြီး Screenshot တင်ပါ။',
    s3t: 'Premium ရယူပါ', s3p: 'စစ်ဆေးအတည်ပြုပြီးတာနဲ့ Premium ကို ချက်ချင်း ထည့်ပေးပါမယ်။',
    recipient: 'Premium ရမည့်သူ Telegram Username', phone: 'ဖုန်းနံပါတ် (အော်ဒါစစ်ရန်)',
    payMethod: 'ငွေပေးချေနည်း ရွေးပါ', shot: 'ငွေလွှဲ Screenshot တင်ပါ', shotHint: 'ပုံကို နှိပ်ပြီး ရွေးပါ (JPEG / PNG / WebP, အများဆုံး 3MB)',
    submit: 'အော်ဒါ အတည်ပြုမယ်', copy: 'Copy', copied: 'Copy ပြီးပြီ ✅',
    noOrders: 'အော်ဒါ မရှိသေးပါ', noOrdersSub: 'ပထမဆုံး Premium ကို ယနေ့ပဲ ဝယ်ယူလိုက်ပါ ⭐',
    total: 'ပေးချေရမည့်ပမာဏ', needShot: 'Screenshot တင်ပေးပါ', needUser: 'Username ထည့်ပေးပါ', needPhone: 'ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပေးပါ (09...)',
    contact: 'ဆက်သွယ်ရန်', back: 'နောက်သို့', accountName: 'အကောင့်အမည်',
    track: 'အော်ဒါ စစ်ဆေးရန်', trackSub: 'Order Code နဲ့ ဖုန်းနံပါတ် ထည့်ပြီး အခြေအနေ ကြည့်နိုင်ပါတယ်',
    orderCode: 'Order Code (ဥပမာ HP-1A2B3C4D)', check: 'စစ်ဆေးမယ်', notFound: 'အော်ဒါ မတွေ့ပါ။ Code နဲ့ ဖုန်းနံပါတ် ပြန်စစ်ပါ',
    successT: 'အော်ဒါ တင်ပြီးပါပြီ! 🎉', successP: 'ငွေလွှဲကို စစ်ဆေးအတည်ပြုပြီးတာနဲ့ Premium ထည့်ပေးပါမယ်။ ဒီ Order Code ကို သိမ်းထားပါ — အခြေအနေ စစ်ဖို့ လိုပါတယ်။',
    viewOrders: 'အော်ဒါ အခြေအနေ ကြည့်မယ်', continueShop: 'ဆက်ကြည့်မယ်',
    webBadge: '🌐 Web မှ တိုက်ရိုက်ဝယ်နိုင်ပြီ', tgBadge: '⭐ Boost အပြည့် · အာမခံပါ',
    approve: 'Approve', reject: 'Reject', delivered: 'Delivered',
    pending: 'စစ်ဆေးနေသည်', approved: 'အတည်ပြုပြီး', deliveredS: 'ပို့ပေးပြီး', rejected: 'ငြင်းပယ်ထားသည်',
    fromWeb: '🌐 Web အော်ဒါ', fromTg: '✈️ Telegram အော်ဒါ',
    footer: 'Creator by HTET MYET AUNG',
  },
  en: {
    sub: 'Buy Telegram Premium safely and quickly with Myanmar payments. Full boost included, warranty covered.',
    premium: '⭐ Premium', gift: '🎁 Gift Link', buy: 'Buy now', home: 'Home', orders: 'My Orders', admin: 'Admin',
    plans: 'Pricing', plansSub: 'Choose the plan that fits you',
    popular: '🔥 MOST POPULAR', best: '💎 BEST VALUE', perMonth: '/ month', save: 'save',
    f1: 'Full boost included', f2: 'Warranty covered', f3: 'Fast delivery',
    how: 'How to buy?', howSub: 'Just 3 simple steps',
    s1t: 'Choose a plan', s1p: 'Pick the Premium duration you want.',
    s2t: 'Pay & upload', s2p: 'Pay via KBZPay / WavePay / AYA Pay and upload the screenshot.',
    s3t: 'Get Premium', s3p: 'Once verified, Premium is activated right away.',
    recipient: 'Recipient Telegram username', phone: 'Phone number (for order tracking)',
    payMethod: 'Choose payment method', shot: 'Upload payment screenshot', shotHint: 'Tap to choose an image (JPEG / PNG / WebP, max 3MB)',
    submit: 'Place order', copy: 'Copy', copied: 'Copied ✅',
    noOrders: 'No orders yet', noOrdersSub: 'Get your first Premium today ⭐',
    total: 'Total to pay', needShot: 'Please upload screenshot', needUser: 'Enter username', needPhone: 'Enter a valid phone number (09...)',
    contact: 'Contact', back: 'Back', accountName: 'Account name',
    track: 'Track your order', trackSub: 'Enter your order code and phone number to check status',
    orderCode: 'Order code (e.g. HP-1A2B3C4D)', check: 'Check status', notFound: 'Order not found. Check code and phone',
    successT: 'Order placed! 🎉', successP: 'Once payment is verified, Premium will be activated. Keep this order code to track your order.',
    viewOrders: 'View order status', continueShop: 'Continue shopping',
    webBadge: '🌐 Order directly from the web', tgBadge: '⭐ Full boost · Warranty',
    approve: 'Approve', reject: 'Reject', delivered: 'Delivered',
    pending: 'Pending review', approved: 'Approved', deliveredS: 'Delivered', rejected: 'Rejected',
    fromWeb: '🌐 Web order', fromTg: '✈️ Telegram order',
    footer: 'Creator by HTET MYET AUNG',
  },
};
const t = k => T[lang][k];
const BADGES = { 'premium-3m': 'popular', 'premium-1y': 'best', 'gift-6m': 'popular', 'gift-1y': 'best' };
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2800); }
async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) } });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'error');
  return data;
}
async function login() {
  if (token) { try { me = await api('/api/me'); return; } catch (e) { token = ''; sessionStorage.removeItem('token'); } }
  if (inTelegram) {
    const d = await api('/api/auth/telegram', { method: 'POST', body: JSON.stringify({ initData: tg.initData }) });
    token = d.token; me = d.user; sessionStorage.setItem('token', token); return;
  }
  if (config.devAuth) {
    const d = await api('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '1001', username: 'devuser' }) });
    token = d.token; me = d.user; sessionStorage.setItem('token', token); return;
  }
  me = null; // web guest mode
}
function navItems() {
  const items = [['home', '🏠', t('home')], ['orders', '🧾', t('orders')]];
  if (me && me.isAdmin) items.push(['admin', '👑', t('admin')]);
  return items;
}
function chrome() {
  $('#topbar').innerHTML = `<div class="topin">
    <a class="logo" href="#" onclick="go('home');return false"><span class="mark">⭐</span>
    <span>H-Premium Store<small>${inTelegram ? 'Telegram Mini App' : 'Web App'}</small></span></a>
    <nav class="topnav">${navItems().map(([v, ic, l]) => `<button class="${view === v ? 'active' : ''}" onclick="go('${v}')">${ic} ${l}</button>`).join('')}</nav>
    <button class="lang" onclick="toggleLang()">${lang === 'my' ? 'EN' : 'မြန်မာ'}</button></div>`;
  $('#bottomnav').innerHTML = navItems().map(([v, ic, l]) =>
    `<button class="${view === v || (v === 'home' && view === 'order') ? 'active' : ''}" onclick="go('${v}')"><span class="ic">${ic}</span>${l}</button>`).join('');
}
window.toggleLang = () => { lang = lang === 'my' ? 'en' : 'my'; localStorage.setItem('lang', lang); render(); };
window.go = v => { view = v; window.scrollTo({ top: 0, behavior: 'smooth' }); render(); };
window.setTab = v => { tab = v; render(); };
window.copyText = async s => { try { await navigator.clipboard.writeText(s); } catch (e) {} toast(t('copied')); };

function planCard(p, i) {
  const badge = BADGES[p.id];
  const per = Math.round(p.price / p.months);
  return `<div class="card ${badge ? 'featured' : ''}" style="animation-delay:${i * 70}ms">
    ${badge ? `<span class="ribbon ${badge === 'best' ? 'violet' : ''}">${t(badge)}</span>` : ''}
    <div class="star">${p.type === 'gift' ? '🎁' : '⭐'}</div>
    <h3>${esc(lang === 'my' ? p.labelMy : p.labelEn)}</h3>
    <div class="permonth">≈ ${per.toLocaleString()} MMK ${t('perMonth')}</div>
    <div class="price">${p.price.toLocaleString()} <small>MMK</small></div>
    <ul class="feats"><li>${t('f1')}</li><li>${t('f2')}</li><li>${t('f3')}</li></ul>
    <button class="btn ${badge ? '' : 'violet'}" onclick="openOrder('${p.id}')">${t('buy')} →</button>
  </div>`;
}
function renderHome() {
  const plans = config.plans.filter(p => p.type === tab);
  return `<main class="wrap">
  <section class="hero">
    <span class="bigstar">⭐</span>
    <h1>H-<span class="gold">Premium</span> Store</h1>
    <p>${t('sub')}</p>
    <div class="pills"><span class="pill">${t('tgBadge')}</span><span class="pill blue">${t('webBadge')}</span>
    <span class="pill blue">KBZPay · WavePay · AYA Pay</span></div>
    <div class="hero-cta"><button class="btn auto" onclick="document.getElementById('plans').scrollIntoView({behavior:'smooth'})">⭐ ${t('plans')}</button>
    <button class="btn auto ghost" onclick="go('orders')">🧾 ${t('track')}</button></div>
  </section>
  <section class="sec" id="plans">
    <h2>${t('plans')}</h2><p class="sub">${t('plansSub')}</p>
    <div class="tabs"><button class="${tab === 'premium' ? 'active' : ''}" onclick="setTab('premium')">${t('premium')}</button>
    <button class="${tab === 'gift' ? 'active' : ''}" onclick="setTab('gift')">${t('gift')}</button></div>
    <div class="grid">${plans.map(planCard).join('')}</div>
  </section>
  <section class="sec">
    <h2>${t('how')}</h2><p class="sub">${t('howSub')}</p>
    <div class="steps">
      <div class="step"><div class="n">1</div><h4>${t('s1t')}</h4><p>${t('s1p')}</p></div>
      <div class="step"><div class="n">2</div><h4>${t('s2t')}</h4><p>${t('s2p')}</p></div>
      <div class="step"><div class="n">3</div><h4>${t('s3t')}</h4><p>${t('s3p')}</p></div>
    </div>
  </section>
  <footer>${t('contact')}: <a href="https://t.me/player00h">@player00h</a> · <a href="https://t.me/h_premiumstorebot">@h_premiumstorebot</a><br>${t('footer')}</footer>
  </main>`;
}
window.openOrder = id => { selectedPlan = config.plans.find(p => p.id === id); screenshot = ''; view = 'order'; window.scrollTo(0, 0); render(); };
function renderOrder() {
  const p = selectedPlan;
  const guest = !me;
  return `<main class="wrap narrow"><div class="panel">
    <div class="row"><h2 style="margin:0">${p.type === 'gift' ? '🎁' : '⭐'} ${esc(lang === 'my' ? p.labelMy : p.labelEn)}</h2>
    <span class="pill">${t('tgBadge')}</span></div>
    <label>${t('recipient')}</label>
    <input id="recipient" placeholder="@username" autocomplete="off" value="${esc(me && me.username ? '@' + me.username : '')}">
    ${guest ? `<label>${t('phone')}</label><input id="phone" placeholder="09xxxxxxxxx" inputmode="tel" autocomplete="tel">` : ''}
    <label>${t('payMethod')}</label>
    <div class="payopts">${config.payments.map(x =>
      `<button type="button" class="payopt ${payMethod === x.id ? 'active' : ''}" onclick="setPay('${x.id}')">${x.name}<small>${x.number}</small></button>`).join('')}</div>
    <div id="payinfo"></div>
    <label>${t('shot')}</label>
    <div class="drop" id="drop"><span class="ic">📸</span><div>${t('shotHint')}</div>
    <input type="file" id="shotfile" accept="image/jpeg,image/png,image/webp" hidden></div>
    <div id="shotpreview"></div>
    <div class="summary"><span>${t('total')}</span><b>${p.price.toLocaleString()} MMK</b></div>
    <button class="btn" id="submitbtn" onclick="submitOrder()">${t('submit')}</button>
    <button class="btn ghost" onclick="go('home')">← ${t('back')}</button>
    <p class="hint">${t('contact')}: <a href="https://t.me/player00h">@player00h</a></p>
  </div></main>`;
}
window.setPay = id => { payMethod = id; render(); const r = $('#recipient'); if (r) r.focus(); };
function bindOrder() {
  const x = config.payments.find(y => y.id === payMethod);
  $('#payinfo').innerHTML = `<div class="payinfo"><div>
    <div class="muted">${x.name} · ${t('accountName')}: ${esc(x.accountName)}</div>
    <div class="num">${x.number}</div></div>
    <button class="copybtn" onclick="copyText('${x.number}')">${t('copy')}</button></div>`;
  const drop = $('#drop'), file = $('#shotfile');
  drop.onclick = () => file.click();
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); handleFile(e.dataTransfer.files[0]); };
  file.onchange = () => handleFile(file.files[0]);
}
function handleFile(f) {
  if (!f) return;
  if (f.size > 3 * 1024 * 1024) return toast('Max 3MB');
  const r = new FileReader();
  r.onload = () => { screenshot = r.result; $('#shotpreview').innerHTML = `<img class="shot" src="${screenshot}" alt="screenshot">`; };
  r.readAsDataURL(f);
}
window.submitOrder = async () => {
  if (submitting) return;
  const recipient = $('#recipient').value.trim();
  if (!recipient) return toast(t('needUser'));
  const phoneEl = $('#phone');
  const phone = phoneEl ? phoneEl.value.trim() : '';
  if (!me && !/^(\+?95|0)9\d{7,11}$/.test(phone.replace(/[\s-]/g, ''))) return toast(t('needPhone'));
  if (!screenshot) return toast(t('needShot'));
  submitting = true;
  const btn = $('#submitbtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
  try {
    const body = { planId: selectedPlan.id, recipient, paymentMethod: payMethod, screenshot, ...(phone ? { phone } : {}) };
    const d = me
      ? await api('/api/orders', { method: 'POST', body: JSON.stringify(body) })
      : await api('/api/web/orders', { method: 'POST', body: JSON.stringify(body) });
    lastOrder = d.order;
    if (!me && lastOrder.orderCode) saveGuestOrder(lastOrder.orderCode, phone);
    if (tg && tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');
    view = 'success'; window.scrollTo(0, 0); render();
  } catch (e) { toast(e.message); }
  submitting = false;
};
function renderSuccess() {
  const o = lastOrder || {};
  return `<main class="wrap narrow"><div class="panel success">
    <span class="big">🎉</span><h2>${t('successT')}</h2><p class="muted">${t('successP')}</p>
    ${o.orderCode ? `<div class="codebox"><div class="muted">Order Code</div><div class="code">${esc(o.orderCode)}</div>
    <button class="btn ghost" onclick="copyText('${esc(o.orderCode)}')">${t('copy')} Code</button></div>` : ''}
    <p class="muted">⭐ ${esc(o.planLabel || '')} · ${(o.price || 0).toLocaleString()} MMK · @${esc(o.recipient || '')}</p>
    <button class="btn" onclick="go('orders')">🧾 ${t('viewOrders')}</button>
    <button class="btn ghost" onclick="go('home')">${t('continueShop')}</button>
  </div></main>`;
}
function saveGuestOrder(code, phone) {
  try {
    const list = JSON.parse(localStorage.getItem('guestOrders') || '[]');
    list.unshift({ code, phone }); localStorage.setItem('guestOrders', JSON.stringify(list.slice(0, 20)));
  } catch (e) {}
}
const statusLabel = s => ({ PENDING: t('pending'), APPROVED: t('approved'), DELIVERED: t('deliveredS'), REJECTED: t('rejected') }[s] || s);
function orderCard(o, admin) {
  return `<div class="order"><div class="row"><b>⭐ ${esc(o.planLabel)}</b><span class="status ${o.status}">${statusLabel(o.status)}</span></div>
  <div class="muted">${o.price.toLocaleString()} MMK · @${esc(o.recipient)} · ${esc(o.paymentMethod)}
  ${o.orderCode ? `<br><span class="code">${esc(o.orderCode)}</span>` : ''}
  ${admin ? `<br>${o.source === 'web' ? t('fromWeb') : t('fromTg')}${o.phone ? ' · 📞 ' + esc(o.phone) : ''}` : ''}
  <br>${new Date(o.createdAt).toLocaleString()}</div>
  ${o.adminNote ? `<div class="muted">📝 ${esc(o.adminNote)}</div>` : ''}
  ${admin && o.screenshot ? `<img class="shot" src="${o.screenshot}" alt="payment screenshot">` : ''}
  ${admin ? `<div class="actions">
    ${o.status === 'PENDING' ? `<button class="btn ok" onclick="setStatus('${o.id}','APPROVED')">${t('approve')}</button><button class="btn danger" onclick="setStatus('${o.id}','REJECTED')">${t('reject')}</button>` : ''}
    ${o.status === 'APPROVED' ? `<button class="btn ok" onclick="setStatus('${o.id}','DELIVERED')">${t('delivered')}</button><button class="btn danger" onclick="setStatus('${o.id}','REJECTED')">${t('reject')}</button>` : ''}
  </div>` : ''}</div>`;
}
async function renderOrders() {
  if (me) {
    const d = await api('/api/orders');
    return `<main class="wrap narrow"><section class="sec" style="margin-top:6px"><h2>🧾 ${t('orders')}</h2></section>
    ${d.orders.length ? d.orders.map(o => orderCard(o)).join('')
      : `<div class="empty"><span class="ic">🧾</span>${t('noOrders')}<br><span class="muted">${t('noOrdersSub')}</span>
         <button class="btn" onclick="go('home')">⭐ ${t('plans')}</button></div>`}</main>`;
  }
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem('guestOrders') || '[]'); } catch (e) {}
  return `<main class="wrap narrow">
    <section class="sec" style="margin-top:6px"><h2>🔍 ${t('track')}</h2><p class="sub">${t('trackSub')}</p></section>
    <div class="panel">
      <label style="margin-top:0">${t('orderCode')}</label>
      <input id="lookup-code" placeholder="HP-XXXXXXXX" autocomplete="off" style="text-transform:uppercase">
      <label>${t('phone')}</label>
      <input id="lookup-phone" placeholder="09xxxxxxxxx" inputmode="tel">
      <button class="btn" id="lookup-btn" onclick="lookupOrder()">${t('check')}</button>
      <div id="lookup-result" style="margin-top:16px"></div>
    </div>
    ${saved.length ? `<section class="sec"><h2>🧾 ${t('orders')}</h2><div id="saved-orders"><div class="skel" style="height:110px"></div></div></section>` : ''}
  </main>`;
}
window.lookupOrder = async () => {
  const code = $('#lookup-code').value.trim(), phone = $('#lookup-phone').value.trim();
  if (!code || !phone) return toast(t('needPhone'));
  const btn = $('#lookup-btn'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
  try {
    const d = await api('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code, phone }) });
    $('#lookup-result').innerHTML = orderCard(d.order);
    saveGuestOrder(d.order.orderCode, phone);
  } catch (e) { $('#lookup-result').innerHTML = `<div class="empty">🔍<br>${t('notFound')}</div>`; }
  btn.disabled = false; btn.textContent = t('check');
};
async function loadSavedGuestOrders() {
  const el = $('#saved-orders'); if (!el) return;
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem('guestOrders') || '[]'); } catch (e) {}
  const cards = [];
  for (const s of saved.slice(0, 10)) {
    try {
      const d = await api('/api/web/orders/lookup', { method: 'POST', body: JSON.stringify({ code: s.code, phone: s.phone }) });
      cards.push(orderCard(d.order));
    } catch (e) {}
  }
  el.innerHTML = cards.length ? cards.join('') : `<div class="empty"><span class="ic">🧾</span>${t('noOrders')}</div>`;
}
async function renderAdmin() {
  const d = await api('/api/admin/orders');
  const s = d.stats;
  return `<main class="wrap"><section class="sec" style="margin-top:6px"><h2>👑 Admin</h2></section>
  <div class="stats">
    <div class="stat"><div class="v">${s.pending}</div><div class="l">⏳ Pending</div></div>
    <div class="stat"><div class="v">${s.approved}</div><div class="l">✅ Approved</div></div>
    <div class="stat"><div class="v">${s.delivered}</div><div class="l">⭐ Delivered</div></div>
    <div class="stat"><div class="v">${s.total}</div><div class="l">🧾 Total</div></div>
    <div class="stat"><div class="v">${s.revenueDelivered.toLocaleString()}</div><div class="l">💰 Revenue MMK</div></div>
  </div>
  ${d.orders.length ? d.orders.map(o => orderCard(o, true)).join('') : `<div class="empty"><span class="ic">🧾</span>${t('noOrders')}</div>`}</main>`;
}
window.setStatus = async (id, status) => {
  try { await api(`/api/admin/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }); toast('✅ ' + status); render(); }
  catch (e) { toast(e.message); }
};
async function render() {
  chrome();
  try {
    $('#app').innerHTML = view === 'home' ? renderHome()
      : view === 'order' ? renderOrder()
      : view === 'success' ? renderSuccess()
      : view === 'orders' ? await renderOrders()
      : await renderAdmin();
    if (view === 'order') bindOrder();
    if (view === 'orders' && !me) loadSavedGuestOrders();
  } catch (e) {
    $('#app').innerHTML = `<main class="wrap narrow"><div class="empty"><span class="ic">⚠️</span>${esc(e.message)}
    <button class="btn" onclick="render()">↻ Retry</button></div></main>`;
  }
  chrome();
}
(async () => {
  try { config = await api('/api/config'); await login(); render(); }
  catch (e) {
    $('#app').innerHTML = `<main class="wrap narrow"><div class="empty"><span class="ic">⭐</span>H-Premium Store<br>${esc(e.message)}</div></main>`;
  }
})();
