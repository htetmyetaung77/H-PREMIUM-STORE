'use strict';
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
let lang = localStorage.getItem('lang') || 'my';
let token = sessionStorage.getItem('token') || '';
let me = null, config = null, view = 'home', tab = 'premium', selectedPlan = null, screenshot = '';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = {
  my: { sub: 'Telegram Premium ကို စိတ်ချစွာ ဝယ်ယူပါ', premium: '⭐ Premium', gift: '🎁 Gift Link', buy: 'ဝယ်မယ်', home: 'ပင်မ', orders: 'အော်ဒါများ', admin: 'Admin', recipient: 'Premium ရမည့်သူ Username', payMethod: 'ငွေပေးချေနည်း', shot: 'ငွေလွှဲ Screenshot', submit: 'အော်ဒါတင်မယ်', copy: 'Copy', copied: 'Copy ပြီးပြီ', noOrders: 'အော်ဒါ မရှိသေးပါ', total: 'စုစုပေါင်း', needShot: 'Screenshot တင်ပေးပါ', needUser: 'Username ထည့်ပေးပါ', placed: 'အော်ဒါတင်ပြီးပြီ! စစ်ဆေးပြီး အကြောင်းပြန်ပါမယ်', approve: 'Approve', reject: 'Reject', delivered: 'Delivered', contact: 'ဆက်သွယ်ရန်', loginFail: 'Telegram ထဲကနေ ဖွင့်ပေးပါ' },
  en: { sub: 'Buy Telegram Premium safely', premium: '⭐ Premium', gift: '🎁 Gift Link', buy: 'Buy', home: 'Home', orders: 'My Orders', admin: 'Admin', recipient: 'Recipient username', payMethod: 'Payment method', shot: 'Payment screenshot', submit: 'Place order', copy: 'Copy', copied: 'Copied', noOrders: 'No orders yet', total: 'Total', needShot: 'Please upload screenshot', needUser: 'Enter username', placed: 'Order placed! We will verify and update you', approve: 'Approve', reject: 'Reject', delivered: 'Delivered', contact: 'Contact', loginFail: 'Please open inside Telegram' },
};
const t = k => T[lang][k];
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2600); }
async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) } });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'error');
  return data;
}
async function login() {
  if (token) { try { me = await api('/api/me'); return; } catch { token = ''; } }
  if (tg && tg.initData) {
    const d = await api('/api/auth/telegram', { method: 'POST', body: JSON.stringify({ initData: tg.initData }) });
    token = d.token; me = d.user; sessionStorage.setItem('token', token); return;
  }
  if (config.devAuth) {
    const d = await api('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '1001', username: 'devuser' }) });
    token = d.token; me = d.user; sessionStorage.setItem('token', token); return;
  }
  throw new Error(t('loginFail'));
}
function header() {
  return `<div class="hero"><button class="lang" onclick="toggleLang()">${lang === 'my' ? 'EN' : 'မြန်မာ'}</button>
  <h1>⭐ H-Premium Store</h1><p>${t('sub')}</p>
  <span class="badge">${esc(lang === 'my' ? config.noteMy : config.noteEn)}</span></div>`;
}
function nav() {
  const items = [['home', '🏠 ' + t('home')], ['orders', '🧾 ' + t('orders')]];
  if (me && me.isAdmin) items.push(['admin', '👑 ' + t('admin')]);
  $('#bottomnav').innerHTML = items.map(([v, l]) => `<button class="${view === v ? 'active' : ''}" onclick="go('${v}')">${l}</button>`).join('');
}
window.toggleLang = () => { lang = lang === 'my' ? 'en' : 'my'; localStorage.setItem('lang', lang); render(); };
window.go = v => { view = v; render(); };
window.setTab = v => { tab = v; render(); };
window.copyText = async s => { try { await navigator.clipboard.writeText(s); } catch {} toast(t('copied')); };
function renderHome() {
  const plans = config.plans.filter(p => p.type === tab);
  return header() + `<main>
  <div class="tabs"><button class="${tab === 'premium' ? 'active' : ''}" onclick="setTab('premium')">${t('premium')}</button>
  <button class="${tab === 'gift' ? 'active' : ''}" onclick="setTab('gift')">${t('gift')}</button></div>
  <div class="grid">${plans.map(p => `<div class="card"><div class="star">⭐</div>
    <h3>${esc(lang === 'my' ? p.labelMy : p.labelEn)}</h3>
    <div class="price">${p.price.toLocaleString()} MMK</div>
    <button onclick="openOrder('${p.id}')">${t('buy')}</button></div>`).join('')}</div>
  <p class="muted" style="text-align:center;margin-top:18px">${t('contact')}: <a href="https://t.me/player00h" style="color:#93c5fd">@player00h</a></p></main>`;
}
window.openOrder = id => { selectedPlan = config.plans.find(p => p.id === id); screenshot = ''; view = 'order'; render(); };
function renderOrder() {
  const p = selectedPlan;
  return header() + `<main><div class="card">
  <h3>⭐ ${esc(lang === 'my' ? p.labelMy : p.labelEn)}</h3>
  <div class="price">${p.price.toLocaleString()} MMK</div>
  <label>${t('recipient')}</label>
  <input id="recipient" placeholder="@username" value="${esc(me && me.username ? '@' + me.username : '')}">
  <label>${t('payMethod')}</label>
  <select id="paymethod">${config.payments.map(x => `<option value="${x.id}">${x.name}</option>`).join('')}</select>
  <div id="payinfo"></div>
  <label>${t('shot')}</label>
  <input type="file" id="shotfile" accept="image/jpeg,image/png,image/webp">
  <div id="shotpreview"></div>
  <button class="primary" onclick="submitOrder()">${t('submit')}</button>
  <button class="primary ghost" onclick="go('home')">← ${t('home')}</button>
  </div></main>`;
}
function bindOrder() {
  const sel = $('#paymethod'); if (!sel) return;
  const show = () => { const x = config.payments.find(y => y.id === sel.value);
    $('#payinfo').innerHTML = `<div class="pay"><div><b>${x.name}</b><div>${x.number}</div><div class="muted">${esc(x.accountName)}</div></div>
    <button onclick="copyText('${x.number}')">${t('copy')}</button></div>
    <div class="row muted"><span>${t('total')}</span><b>${selectedPlan.price.toLocaleString()} MMK</b></div>`; };
  sel.onchange = show; show();
  $('#shotfile').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 3 * 1024 * 1024) return toast('Max 3MB');
    const r = new FileReader();
    r.onload = () => { screenshot = r.result; $('#shotpreview').innerHTML = `<img class="shot" src="${screenshot}">`; };
    r.readAsDataURL(f);
  };
}
window.submitOrder = async () => {
  const recipient = $('#recipient').value.trim();
  if (!recipient) return toast(t('needUser'));
  if (!screenshot) return toast(t('needShot'));
  try {
    await api('/api/orders', { method: 'POST', body: JSON.stringify({ planId: selectedPlan.id, recipient, paymentMethod: $('#paymethod').value, screenshot }) });
    toast(t('placed')); view = 'orders'; render();
  } catch (e) { toast(e.message); }
};
function orderCard(o, admin) {
  return `<div class="card" style="margin-bottom:12px"><div class="row"><b>⭐ ${esc(o.planLabel)}</b><span class="status ${o.status}">${o.status}</span></div>
  <div class="muted">${o.price.toLocaleString()} MMK · @${esc(o.recipient)} · ${esc(o.paymentMethod)}<br>${esc(o.id)} · ${new Date(o.createdAt).toLocaleString()}</div>
  ${o.adminNote ? `<div class="muted">${esc(o.adminNote)}</div>` : ''}
  ${admin && o.screenshot ? `<img class="shot" src="${o.screenshot}">` : ''}
  ${admin ? `<div class="actions">
    ${o.status === 'PENDING' ? `<button class="primary ok" onclick="setStatus('${o.id}','APPROVED')">${t('approve')}</button><button class="primary danger" onclick="setStatus('${o.id}','REJECTED')">${t('reject')}</button>` : ''}
    ${o.status === 'APPROVED' ? `<button class="primary ok" onclick="setStatus('${o.id}','DELIVERED')">${t('delivered')}</button>` : ''}
  </div>` : ''}</div>`;
}
async function renderOrders() {
  const d = await api('/api/orders');
  return header() + `<main>${d.orders.length ? d.orders.map(o => orderCard(o)).join('') : `<div class="empty">🧾<br>${t('noOrders')}</div>`}</main>`;
}
async function renderAdmin() {
  const d = await api('/api/admin/orders');
  const s = d.stats;
  return header() + `<main><div class="grid" style="margin-bottom:12px">
  <div class="card"><div class="muted">Pending</div><div class="price">${s.pending}</div></div>
  <div class="card"><div class="muted">Delivered</div><div class="price">${s.delivered}</div></div>
  <div class="card"><div class="muted">Total</div><div class="price">${s.total}</div></div>
  <div class="card"><div class="muted">Revenue</div><div class="price">${s.revenueDelivered.toLocaleString()}</div></div></div>
  ${d.orders.length ? d.orders.map(o => orderCard(o, true)).join('') : `<div class="empty">${t('noOrders')}</div>`}</main>`;
}
window.setStatus = async (id, status) => {
  try { await api(`/api/admin/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }); render(); }
  catch (e) { toast(e.message); }
};
async function render() {
  nav();
  try {
    $('#app').innerHTML = view === 'home' ? renderHome()
      : view === 'order' ? renderOrder()
      : view === 'orders' ? await renderOrders()
      : await renderAdmin();
    if (view === 'order') bindOrder();
  } catch (e) { $('#app').innerHTML = header() + `<main><div class="empty">${esc(e.message)}</div></main>`; }
  nav();
}
(async () => {
  try { config = await api('/api/config'); await login(); render(); }
  catch (e) { document.body.innerHTML = `<div class="empty" style="padding-top:80px">⭐ H-Premium Store<br>${esc(e.message)}</div>`; }
})();
