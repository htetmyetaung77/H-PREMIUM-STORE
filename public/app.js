'use strict';
const tg = window.Telegram && window.Telegram.WebApp;
const inTelegram = !!(tg && tg.initData);
if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor('#0d0d0f'); tg.setBackgroundColor('#0d0d0f'); } catch (e) {} }
let lang = localStorage.getItem('lang') || 'my';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';
let me = null, config = null, view = 'home', category = 'pubg', filter = 'all', query = '';
let detailPlan = null, screenshot = '', payMethod = 'kbzpay', lastOrders = [], submitting = false;
let cart = []; let homeReviews = null, detailReviews = null; const reviewRating = {};
try { cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch (e) { cart = []; }
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = {
  my: {
    searchPh: 'ရှာရန်… (ဥပမာ Telegram Premium, MLBB, Stars)', search: 'ရှာ',
    sub: 'Telegram Premium, MLBB Diamond, PUBG UC နှင့် Telegram Stars များကို မြန်မာငွေပေးချေမှုဖြင့် စိတ်ချစွာ ဝယ်ယူနိုင်ပါပြီ။',
    premium: 'Telegram Premium', gift: 'Telegram Premium Gift', 'premium-mmk': 'Telegram Premium MMK', stars: 'Telegram Stars', 'ai-apps': 'AI & Apps', vpn: 'VPN', mlbb: 'MLBB Diamonds', pubg: 'PUBG UC', 'other-services': 'အခြား Service များ', smm: 'SMM Boost', smmLink: 'Boost လုပ်မည့် Link / Username (ဥပမာ https://t.me/channel/123)', needSmm: 'Link / Username မှန်ကန်စွာ ထည့်ပေးပါ', smmWarn: '⚠️ Fake engagement ကြောင့် account ကန့်သတ်/ပိတ်ခံရနိုင်ပါသည်။ ကိုယ့်တာဝန်ဖြင့် ဝယ်ယူပါ။', smmClosed: 'SMM Boost အော်ဒါ ခဏ ပိတ်ထားပါသည် — မကြာမီ ပြန်ဖွင့်ပါမည်', all: 'အားလုံး', priceNote: 'ဈေးနှုန်းများ အတက်အကျ ရှိနိုင်ပါသည်',
    buy: 'ဝယ်ယူမယ်', addCart: 'Cart ထည့်မယ်', added: 'Cart ထဲ ထည့်ပြီးပြီ 🛒',
    home: 'ပင်မ', shop: 'ဆိုင်ခန်း', cart: 'Cart', orders: 'အော်ဒါများ', admin: 'Admin',
    plans: 'ဈေးနှုန်းများ', plansSub: 'ကိုယ်နဲ့ ကိုက်ညီတဲ့ Plan ကို ရွေးချယ်ပါ', seeAll: 'အားလုံးကြည့်ရန် →',
    categories: 'အမျိုးအစားများ', productList: 'Product များ', results: 'ခု တွေ့ရှိသည်',
    popular: 'BESTSELLER', best: 'POPULAR', perMonth: 'တစ်လ', duration: 'သက်တမ်း ရွေးပါ',
    f1: 'Boost အပြည့်ပါ', f2: 'အာမခံပါသည်', f3: 'မြန်ဆန်စွာ ပို့ပေးသည်', f4: 'Stories limit မရှိ တင်နိုင်သည်',
    how: 'ဘယ်လိုဝယ်ရမလဲ?', howSub: 'အဆင့် ၃ ဆင့်တည်းနဲ့ ပြီးပါပြီ',
    s1t: 'Plan ရွေးပါ', s1p: 'ကိုယ်လိုချင်တဲ့ Telegram Premium သက်တမ်းကို ရွေးပြီး Cart ထဲ ထည့်ပါ။',
    s2t: 'ငွေလွှဲပါ', s2p: 'KBZPay / WavePay / AYA Pay နဲ့ လွှဲပြီး Screenshot တင်ပါ။',
    s3t: 'Telegram Premium ရယူပါ', s3p: 'စစ်ဆေးအတည်ပြုပြီးတာနဲ့ Telegram Premium ကို ချက်ချင်း ထည့်ပေးပါမယ်။',
    recipient: 'Telegram Premium ရမည့်သူ Telegram Username', mlbbId: 'MLBB ID + Server ID (ဥပမာ 12345678 (1234))', needMlbb: 'MLBB ID + Server ID မှန်ကန်စွာ ထည့်ပေးပါ (ဥပမာ 12345678 (1234))', pubgId: 'PUBG Player ID (ဥပမာ 5123456789)', needPubg: 'PUBG Player ID မှန်ကန်စွာ ထည့်ပေးပါ (ကိန်းဂဏန်းသာ)', pubgF1: 'Player ID ဖြင့် တိုက်ရိုက် ထည့်ပေးသည်', gameF1: 'MLBB ID + Server ID ဖြင့် တိုက်ရိုက် ထည့်ပေးသည်', gameF2: 'ID မှန်ကန်ကြောင်း သေချာစစ်ပေးပါ', pkg: 'Package ရွေးပါ', phone: 'ဖုန်းနံပါတ် (အော်ဒါစစ်ရန်)',
    payMethod: 'ငွေပေးချေနည်း ရွေးပါ', shot: 'ငွေလွှဲ Screenshot တင်ပါ', shotHint: 'ပုံကို နှိပ်ပြီး ရွေးပါ (JPEG / PNG / WebP, အများဆုံး 3MB)',
    checkout: 'Checkout', submit: 'အော်ဒါ အတည်ပြုမယ်', copy: 'Copy', copied: 'Copy ပြီးပြီ ✅',
    cartTitle: '🛒 Product Cart', cartEmpty: 'Cart ထဲမှာ ဘာမှ မရှိသေးပါ', cartEmptySub: 'ကြိုက်တဲ့ Telegram Premium plan ကို ရွေးပြီး Cart ထဲ ထည့်လိုက်ပါ ⭐',
    remove: 'ဖယ်ရှားမယ်', subtotal: 'စုစုပေါင်း', total: 'ပေးချေရမည့်ပမာဏ', items: 'ပစ္စည်း',
    noOrders: 'အော်ဒါ မရှိသေးပါ', noOrdersSub: 'ပထမဆုံး Telegram Premium ကို ယနေ့ပဲ ဝယ်ယူလိုက်ပါ ⭐',
    noResults: 'ရှာဖွေမှုနဲ့ ကိုက်ညီတာ မတွေ့ပါ', noResultsSub: 'အခြား စာလုံးနဲ့ ပြန်ရှာကြည့်ပါ',
    needShot: 'Screenshot တင်ပေးပါ', needUser: 'Username ထည့်ပေးပါ', needPhone: 'ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပေးပါ (09...)',
    contact: 'ဆက်သွယ်ရန်', back: 'နောက်သို့', accountName: 'အကောင့်အမည်',
    track: 'အော်ဒါ စစ်ဆေးရန်', trackSub: 'Order Code နဲ့ ဖုန်းနံပါတ် ထည့်ပြီး အခြေအနေ ကြည့်နိုင်ပါတယ်',
    orderCode: 'Order Code (ဥပမာ HP-1A2B3C4D)', check: 'စစ်ဆေးမယ်', notFound: 'အော်ဒါ မတွေ့ပါ။ Code နဲ့ ဖုန်းနံပါတ် ပြန်စစ်ပါ',
    successT: 'အော်ဒါ တင်ပြီးပါပြီ!', successP: 'ငွေလွှဲကို စစ်ဆေးအတည်ပြုပြီးတာနဲ့ Telegram Premium ထည့်ပေးပါမယ်။ ဒီ Order Code ကို သိမ်းထားပါ — အခြေအနေ စစ်ဖို့ လိုပါတယ်။',
    viewOrders: 'အော်ဒါ အခြေအနေ ကြည့်မယ်', continueShop: 'ဆက်ဝယ်မယ်',
    webBadge: '🌐 Web မှ တိုက်ရိုက်ဝယ်နိုင်ပြီ', tgBadge: '⭐ Boost အပြည့် · အာမခံပါ',
    approve: 'Approve', reject: 'Reject', delivered: 'Delivered',
    pending: 'စစ်ဆေးနေသည်', approved: 'အတည်ပြုပြီး', deliveredS: 'ပို့ပေးပြီး', rejected: 'ငြင်းပယ်ထားသည်',
    fromWeb: '🌐 Web အော်ဒါ', fromTg: '✈️ Telegram အော်ဒါ', footer: 'Creator by HTET MYET AUNG',
    detailSub: 'Telegram Premium အပြည့်အဝ ခံစားနိုင်မည့် plan ဖြစ်ပါတယ်', trending: 'Trending Telegram Premium', shopNow: 'SHOP NOW', heroEyebrow: 'TELEGRAM PREMIUM · MYANMAR', heroTitle: 'Telegram Premium အပြည့်အဝ<br><span class="blue">ခံစားလိုက်ပါ</span>', promoEyebrow: 'TELEGRAM PREMIUM', promoTitle: 'Telegram Premium ၃ လ<br><span class="blue">72,000 MMK</span>', promoSub: 'Telegram Premium MMK ၃ လ / ၆ လ / ၁ နှစ် နှင့် Gift Plan များ ရနိုင်ပါသည်။', explore: 'Telegram Premium ကြည့်ရန်', otherServices: 'အခြား service များ အတွက် @player00h ကို ဆက်သွယ်ပါ', contactBtn: '@player00h ကို ဆက်သွယ်မယ်', contactOnly: 'ဆိုင်တွင် တိုက်ရိုက် မရောင်းပါ — အသေးစိတ်အတွက် ဆက်သွယ်ပါ', contactOnlySub: 'ဈေးနှုန်း မဖော်ပြထားပါ။ Cart / Order မရှိပါ၊ chat မှာပဲ ဆက်သွယ်မေးမြန်းနိုင်ပါသည်။', reviews:'Customer Review များ', reviewsSub:'ဝယ်ယူပြီး ပို့ပေးပြီးသော customer များ၏ အစစ် review များ', noReviews:'Review မရှိသေးပါ', noReviewsSub:'ပထမဆုံး review ကို ဝယ်ယူပြီးသူများက ရေးသားနိုင်ပါသည် ⭐', writeReview:'Review ရေးရန်', reviewPh:'အတွေ့အကြုံ ရေးပါ…', submitReview:'Review တင်မယ်', reviewPending:'⏳ Review စစ်ဆေးနေသည် — အတည်ပြုပြီးမှ ပေါ်ပါမည်', reviewApproved:'✅ Review အတည်ပြုပြီး', reviewRejected:'Review ငြင်းပယ်ထားသည်', reviewThanks:'Review တင်ပြီးပါပြီ ⭐ Admin အတည်ပြုပြီးမှ ပေါ်ပါမည်', needRating:'Star ရွေးပေးပါ', needReviewText:'Review စာ ရေးပေးပါ', verifiedBuyer:'ဝယ်ယူပြီး ✓', adminReviews:'Review များ စီမံရန်', reviewCount:'review', gameTopUp:'Game Top-Up ဈေးနှုန်းများ', gameTopUpSub:'PUBG UC နှင့် MLBB Diamond — package ကို နှိပ်ပြီး Cart ထည့်ပါ', ucPrices:'PUBG UC ဈေးနှုန်း', diaPrices:'MLBB Diamond ဈေးနှုန်း', tapAdd:'နှိပ်ပြီး Cart ထည့်ရန်', vpnRedirect:'VPN ဝယ်ယူရန် အရမ်းတန် Data စတိုးသို့ သွားပါ', vpnNotice:'VPN ကို ဒီဆိုင်မှာ မရောင်းတော့ပါ — အရမ်းတန် Data စတိုး @AyanTanStoreBot တွင် ဝယ်ယူပါ', vpnBtn:'အရမ်းတန် Data စတိုးသို့ သွားမယ်', alwaysOpen:'ဆိုင်အမြဲဖွင့်ပါသည် · Always Open', alwaysOpenSub:'၂၄ နာရီ အချိန်မရွေး အော်ဒါတင်နိုင်ပါသည်', faq:'မေးလေ့ရှိသော မေးခွန်းများ (FAQ)', faqSub:'ဝယ်ယူမှုနဲ့ ပတ်သက်ပြီး သိထားသင့်သည်များ', guide:'ဝယ်ယူနည်း အဆင့်ဆင့်', guideSub:'ပထမဆုံး ဝယ်မည့်သူများအတွက် လမ်းညွှန်',
  },
  en: {
    searchPh: 'Search… (e.g. VIP, MLBB, Stars, VPN)', search: 'Search',
    sub: 'Buy Telegram Premium, MLBB Diamonds, PUBG UC and Telegram Stars safely with Myanmar payments.',
    premium: 'Telegram Premium', gift: 'Telegram Premium Gift', 'premium-mmk': 'Telegram Premium MMK', stars: 'Telegram Stars', 'ai-apps': 'AI & Apps', vpn: 'VPN', mlbb: 'MLBB Diamonds', pubg: 'PUBG UC', 'other-services': 'Other Services', smm: 'SMM Boost', smmLink: 'Link / username to boost (e.g. https://t.me/channel/123)', needSmm: 'Enter a valid link / username', smmWarn: '⚠️ Fake engagement can get accounts restricted or banned. Buy at your own risk.', smmClosed: 'SMM Boost ordering is temporarily closed — opening soon', all: 'All', priceNote: 'Prices may change',
    buy: 'Buy now', addCart: 'Add to cart', added: 'Added to cart 🛒',
    home: 'Home', shop: 'Shop', cart: 'Cart', orders: 'Orders', admin: 'Admin',
    plans: 'Pricing', plansSub: 'Choose the plan that fits you', seeAll: 'See all →',
    categories: 'Cat', productList: 'Products', results: 'found',
    popular: 'BESTSELLER', best: 'POPULAR', perMonth: '/ month', duration: 'Choose duration',
    f1: 'Full boost included', f2: 'Warranty covered', f3: 'Fast delivery', f4: 'Unlimited Stories',
    how: 'How to buy?', howSub: 'Just 3 simple steps',
    s1t: 'Choose a plan', s1p: 'Pick the Telegram Premium duration you want and add it to cart.',
    s2t: 'Pay & upload', s2p: 'Pay via KBZPay / WavePay / AYA Pay and upload the screenshot.',
    s3t: 'Get Telegram Premium', s3p: 'Once verified, Telegram Premium is activated right away.',
    recipient: 'Recipient Telegram username', mlbbId: 'MLBB ID + Server ID (e.g. 12345678 (1234))', needMlbb: 'Enter a valid MLBB ID + Server ID (e.g. 12345678 (1234))', pubgId: 'PUBG Player ID (e.g. 5123456789)', needPubg: 'Enter a valid PUBG Player ID (digits only)', pubgF1: 'Topped up directly to your Player ID', gameF1: 'Topped up directly to your MLBB ID + Server ID', gameF2: 'Please double-check your ID is correct', pkg: 'Choose a package', phone: 'Phone number (for order tracking)',
    payMethod: 'Choose payment method', shot: 'Upload payment screenshot', shotHint: 'Tap to choose an image (JPEG / PNG / WebP, max 3MB)',
    checkout: 'Checkout', submit: 'Place order', copy: 'Copy', copied: 'Copied ✅',
    cartTitle: '🛒 Product Cart', cartEmpty: 'Your cart is empty', cartEmptySub: 'Pick a Telegram Premium plan and add it to your cart ⭐',
    remove: 'Remove', subtotal: 'Subtotal', total: 'Total to pay', items: 'items',
    noOrders: 'No orders yet', noOrdersSub: 'Get your first Telegram Premium today ⭐',
    noResults: 'No matching plans', noResultsSub: 'Try a different search',
    needShot: 'Please upload screenshot', needUser: 'Enter username', needPhone: 'Enter a valid phone number (09...)',
    contact: 'Contact', back: 'Back', accountName: 'Account name',
    track: 'Track your order', trackSub: 'Enter your order code and phone number to check status',
    orderCode: 'Order code (e.g. HP-1A2B3C4D)', check: 'Check status', notFound: 'Order not found. Check code and phone',
    successT: 'Order placed!', successP: 'Once payment is verified, Telegram Premium will be activated. Keep this order code to track your order.',
    viewOrders: 'View order status', continueShop: 'Continue shopping',
    webBadge: '🌐 Order directly from the web', tgBadge: '⭐ Full boost · Warranty',
    approve: 'Approve', reject: 'Reject', delivered: 'Delivered',
    pending: 'Pending review', approved: 'Approved', deliveredS: 'Delivered', rejected: 'Rejected',
    fromWeb: '🌐 Web order', fromTg: '✈️ Telegram order', footer: 'Creator by HTET MYET AUNG',
    detailSub: 'A plan with the full Telegram Premium experience', trending: 'Trending Telegram Premium', shopNow: 'SHOP NOW', heroEyebrow: 'TELEGRAM PREMIUM · MYANMAR', heroTitle: 'TELEGRAM PREMIUM<br><span class="blue">FOR EVERY NEED.</span>', promoEyebrow: 'TELEGRAM PREMIUM', promoTitle: 'TELEGRAM PREMIUM 3 MONTHS<br><span class="blue">72,000 MMK</span>', promoSub: 'Telegram Premium MMK 3 / 6 / 12 months and Gift Plans available.', explore: 'VIEW TELEGRAM PREMIUM', otherServices: 'For other services, contact @player00h', contactBtn: 'Contact @player00h', contactOnly: 'Not sold directly in the store — contact us for details', contactOnlySub: 'No prices listed. No cart / order — please ask via chat only.', reviews:'Customer Reviews', reviewsSub:'Real reviews from delivered orders', noReviews:'No reviews yet', noReviewsSub:'Delivered customers can write the first review ⭐', writeReview:'Write a review', reviewPh:'Share your experience…', submitReview:'Submit review', reviewPending:'⏳ Review pending admin approval', reviewApproved:'✅ Review approved', reviewRejected:'Review rejected', reviewThanks:'Review submitted ⭐ It will appear after admin approval', needRating:'Please choose stars', needReviewText:'Please write your review', verifiedBuyer:'Verified buyer ✓', adminReviews:'Manage reviews', reviewCount:'reviews', gameTopUp:'Game Top-Up Prices', gameTopUpSub:'PUBG UC and MLBB Diamonds — tap a package to add to cart', ucPrices:'PUBG UC Prices', diaPrices:'MLBB Diamond Prices', tapAdd:'Tap to add to cart', vpnRedirect:'Buy VPN at Ayan Tan Data Store', vpnNotice:'VPN is no longer sold here — buy it at အရမ်းတန် Data စတိုး @AyanTanStoreBot', vpnBtn:'Go to Ayan Tan Data Store', alwaysOpen:'Always Open', alwaysOpenSub:'Order anytime, 24 hours', faq:'Frequently Asked Questions (FAQ)', faqSub:'Good to know before you buy', guide:'Step-by-step buying guide', guideSub:'For first-time buyers',
  },
};
const t = k => T[lang][k];
const BADGES = { 'premium-mmk-3m': 'popular', 'premium-mmk-1y': 'best', 'gift-1y': 'popular', 'mlbb-weekly-pass': 'popular', 'mlbb-dia-706': 'best', 'mlbb-double-500': 'popular' };
const TYPE_ICON = { 'premium-mmk': '💎', gift: '🎁', stars: '⭐', 'ai-apps': '🤖', vpn: '🫥', mlbb: '🎮', pubg: '🪖', smm: '🚀' };
const smmOn = () => !!(config && config.smm && config.smm.enabled);
const smmNotice = () => (config && config.smm && (lang === 'my' ? config.smm.noticeMy : config.smm.noticeEn)) || t('smmClosed');
const planIcon = p => p.icon || TYPE_ICON[p.type] || '⭐';
const planNote = p => (lang === 'my' ? p.noteMy : p.noteEn) || '';
const recipientDisplay = r => /^\d+ \(\d+\)$/.test(String(r || '')) ? '🎮 ' + r : /^https?:\/\//.test(String(r || '')) ? '🔗 ' + r : /^\d{5,15}$/.test(String(r || '')) ? '🪖 ' + r : '@' + (r || '');
const CATS = [
  ['pubg', '🪖', 'pubg'], ['mlbb', '🎮', 'mlbb'],
  ['premium-mmk', '💎', 'premium-mmk'], ['gift', '🎁', 'gift'],
  ['stars', '⭐', 'stars'], ['smm', '🚀', 'smm'], ['ai-apps', '🤖', 'ai-apps'], ['vpn', '🫥', 'vpn'], ['other-services', '💬', 'other-services'],
];
const AYANTAN_URL = 'https://t.me/AyanTanStoreBot';
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2800); }
async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) } });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'error');
  return data;
}
async function login() {
  if (token) { try { me = await api('/api/me'); return; } catch (e) { token = ''; sessionStorage.removeItem('token'); localStorage.removeItem('token'); } }
  try {
    if (inTelegram) {
      const d = await api('/api/auth/telegram', { method: 'POST', body: JSON.stringify({ initData: tg.initData }) });
      token = d.token; me = d.user; sessionStorage.setItem('token', token); return;
    }
    if (config.devAuth) {
      const d = await api('/api/auth/dev', { method: 'POST', body: JSON.stringify({ id: '1001', username: 'devuser' }) });
      token = d.token; me = d.user; sessionStorage.setItem('token', token); return;
    }
  } catch (e) { /* fall through to login gate */ }
  me = null;
}
// ---------- cart ----------
const planById = id => config.plans.find(p => p.id === id);
const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);
const cartTotal = () => cart.reduce((s, i) => { const p = planById(i.planId); return s + (p ? p.price * i.qty : 0); }, 0);
function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); }
window.addToCart = (id, goCart) => {
  const _p = planById(id); if (_p && _p.type === 'vpn') { toast(t('vpnNotice')); window.open(AYANTAN_URL, '_blank'); return; }
  if (_p && _p.type === 'smm' && !smmOn()) { toast(smmNotice()); return; }
  const found = cart.find(i => i.planId === id);
  if (found) found.qty = Math.min(found.qty + 1, 10); else cart.push({ planId: id, qty: 1 });
  saveCart();
  if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
  if (goCart) { view = 'cart'; window.scrollTo(0, 0); render(); }
  else { toast(t('added')); chrome(); }
};
window.setQty = (id, delta) => {
  const item = cart.find(i => i.planId === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.planId !== id);
  if (item.qty > 10) item.qty = 10;
  saveCart(); render();
};
window.removeFromCart = id => { cart = cart.filter(i => i.planId !== id); saveCart(); render(); };
// ---------- PWA install ----------
let deferredInstall = null;
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; chrome(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; toast(lang === 'my' ? '✅ App install ပြီးပါပြီ' : '✅ App installed'); chrome(); });
window.installApp = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  const choice = await deferredInstall.userChoice.catch(() => null);
  if (choice && choice.outcome === 'accepted') deferredInstall = null;
  chrome();
};
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
// ---------- chrome / nav ----------
function navItems() {
  if (me && me.isAdmin) return [['home', '🏠', t('home')], ['cart', '🛒', t('cart')], ['list', '🛍️', t('shop')], ['orders', '🧾', t('orders')], ['admin', '👑', t('admin')]];
  return [['home', '🏠', t('home')], ['list', '▦', t('categories')], ['shop', '🛍️', t('shop')], ['cart', '🏷️', t('cart')], ['orders', '👤', t('orders')]];
}
const navActive = v => view === v || (v === 'shop' && (view === 'list' || view === 'detail')) || (v === 'list' && view === 'detail') || (v === 'cart' && view === 'success');
const navTarget = v => v === 'shop' ? 'list' : v;
function chrome() {
  const n = cartCount();
  document.body.classList.toggle('login-gated', !me);
  if (!me) { $('#bottomnav').innerHTML = ''; $('#bottomnav').style.display = 'none'; } else { $('#bottomnav').style.display = ''; }
  $('#topbar').innerHTML = `<div class="topin">
    <a class="logo" href="#" onclick="go('home');return false"><span class="mark">H</span>
    <span>H-Premium<small>Telegram Premium · Boost · Warranty</small></span></a>
    ${me ? `<nav class="topnav">${navItems().map(([v, ic, l]) => `<button class="${navActive(v) ? 'active' : ''}" onclick="go('${navTarget(v)}')">${ic} ${l}${v === 'cart' && n ? ` (${n})` : ''}</button>`).join('')}</nav>` : ''}
    ${deferredInstall && !isStandalone() ? `<button class="installbtn" onclick="installApp()">📲 ${lang === 'my' ? 'App ရယူရန်' : 'Install App'}</button>` : ''}
    ${me ? `<button class="iconbtn" onclick="go('orders')" aria-label="notifications">🔔</button>
    <button class="cartbtn" onclick="go('cart')" aria-label="cart">🛒${n ? `<span class="badge">${n}</span>` : ''}</button>` : ''}
    <button class="iconbtn themebtn" onclick="toggleTheme()" aria-label="dark mode" title="Dark / Night Mode">${theme === 'dark' ? '☀️' : '🌙'}</button>
    <button class="lang" onclick="toggleLang()">${lang === 'my' ? 'EN' : 'မြန်မာ'}</button></div>`;
  $('#bottomnav').innerHTML = !me ? '' : navItems().map(([v, ic, l]) =>
    `<button class="${v === 'shop' || (me && me.isAdmin && v === 'list') ? 'center' : ''} ${navActive(v) ? 'active' : ''}" onclick="go('${navTarget(v)}')"><span class="ic">${ic}</span><span class="lbl">${l}</span>${v === 'cart' && n ? `<span class="badge">${n}</span>` : ''}</button>`).join('');
}
window.toggleLang = () => { lang = lang === 'my' ? 'en' : 'my'; localStorage.setItem('lang', lang); render(); updateAuthBar(); };
// ---------- dark / night mode ----------
window.toggleTheme = () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('hp-theme', theme); } catch (e) {}
  chrome(); updateAuthBar();
};
// ---------- Telegram Login Widget (web only) ----------
function updateAuthBar() {
  const bar = $('#authbar'); if (!bar) return;
  if (inTelegram || !me) { bar.innerHTML = ''; bar.style.display = 'none'; return; }
  bar.style.display = '';
  if (me) {
    const name = esc(me.firstName || me.username || 'Telegram');
    bar.innerHTML = `<div class="authin"><span class="authuser">${me.photoUrl ? `<img src="${esc(me.photoUrl)}" alt="">` : '👤'}<b>${name}</b>${me.username ? `<small>@${esc(me.username)}</small>` : ''}</span><button class="logoutbtn" onclick="logout()">${lang === 'my' ? 'ထွက်မယ်' : 'Logout'}</button></div>`;
    return;
  }
  bar.innerHTML = `<div class="authin"><span class="authhint">${lang === 'my' ? 'Telegram နဲ့ ဝင်ပြီး အော်ဒါတွေ ကြည့်ပါ' : 'Log in with Telegram to see your orders'}</span><span id="tg-login-widget"></span></div>`;
  const mount = $('#tg-login-widget');
  const s = document.createElement('script');
  s.async = true; s.src = 'https://telegram.org/js/telegram-widget.js?22';
  s.setAttribute('data-telegram-login', (config && config.telegramLoginBot) || 'h_premiumstorebot');
  s.setAttribute('data-size', 'medium'); s.setAttribute('data-radius', '12');
  s.setAttribute('data-onauth', 'onTelegramAuth(user)');
  mount.appendChild(s);
}


// ---------- Maintenance Mode ----------
function renderMaintenance() {
  const m = (config && config.maintenance) || {};
  const my = lang === 'my';
  return `<main class="wrap narrow"><section class="login-gate panel maintenance-screen">
    <div class="gate-star">🛠️</div>
    <h1>${my ? 'ပြုပြင်ထိန်းသိမ်းနေပါသည်' : 'Under Maintenance'}</h1>
    <p class="muted">${esc(my ? (m.messageMy || '') : (m.messageEn || ''))}</p>
    <p class="muted">${esc(my ? (m.messageEn || '') : (m.messageMy || ''))}</p>
    <button class="btn gold" onclick="refreshMaintenance()">↻ ${my ? 'ပြန်စစ်မယ်' : 'Check again'}</button>
    <p class="hint">${my ? 'အကူအညီလိုပါက' : 'Need help?'} <a href="https://t.me/player00h">@player00h</a></p>
  </section></main>`;
}
window.refreshMaintenance = async () => {
  try { const d = await api('/api/maintenance/status'); config.maintenance = d.maintenance; } catch (e) {}
  render();
};
window.toggleMaintenance = async enabled => {
  const myEl = document.getElementById('maint-my'), enEl = document.getElementById('maint-en');
  try {
    const d = await api('/api/admin/maintenance', { method: 'POST', body: JSON.stringify({
      enabled, messageMy: myEl ? myEl.value : undefined, messageEn: enEl ? enEl.value : undefined }) });
    config.maintenance = d.maintenance;
    toast(d.maintenance.enabled ? '🛠️ Maintenance ON' : '✅ Maintenance OFF');
    render();
  } catch (e) { toast(e.message); }
};
// ---------- Telegram login gate (whole store requires login) ----------
function mountLoginWidget(elId) {
  const mount = document.getElementById(elId); if (!mount) return;
  mount.innerHTML = '';
  const s = document.createElement('script');
  s.async = true; s.src = 'https://telegram.org/js/telegram-widget.js?22';
  s.setAttribute('data-telegram-login', (config && config.telegramLoginBot) || 'h_premiumstorebot');
  s.setAttribute('data-size', 'large'); s.setAttribute('data-radius', '12');
  s.setAttribute('data-onauth', 'onTelegramAuth(user)');
  mount.appendChild(s);
}
function renderLoginGate() {
  const my = lang === 'my';
  return `<main class="wrap narrow"><section class="login-gate panel">
    <div class="gate-star">⭐</div>
    <h1>H-Premium Store</h1>
    <p class="gate-title">${my ? 'Telegram နဲ့ အရင် Login ဝင်ပါ' : 'Log in with Telegram first'}</p>
    <p class="muted">${my ? 'ဆိုင်ထဲ ဝင်ရန် Telegram အကောင့်ဖြင့် Login ဝင်ရန် လိုအပ်ပါသည်။ Login ဝင်ပြီးမှ ဈေးနှုန်းများ ကြည့်ရှု၊ အော်ဒါတင်နိုင်ပါမည်။' : 'You must log in with your Telegram account to enter the store, see prices and place orders.'}</p>
    ${inTelegram
      ? `<p class="muted">${my ? 'Mini App မှ အလိုအလျောက် Login မအောင်မြင်ပါ။ ပြန်ကြိုးစားပါ။' : 'Automatic Mini App login failed. Please retry.'}</p>
         <button class="btn gold" onclick="retryLogin()">↻ ${my ? 'ပြန်ကြိုးစားမယ်' : 'Retry login'}</button>`
      : `<div id="tg-login-gate" class="gate-widget"></div>
         <p class="hint">${my ? 'Telegram ခလုတ်ကို နှိပ်ပြီး အတည်ပြုပါ။ Password မတောင်းပါ။' : 'Tap the Telegram button and confirm. We never ask for your password.'}</p>
         <a class="btn ghost" href="https://t.me/h_premiumstorebot" target="_blank" rel="noopener">✈️ @h_premiumstorebot</a>`}
    <p class="hint">${my ? 'အကူအညီလိုပါက' : 'Need help?'} <a href="https://t.me/player00h">@player00h</a></p>
  </section></main>`;
}
window.retryLogin = async () => { await login(); updateAuthBar(); render(); };
window.onTelegramAuth = async user => {
  try {
    const d = await api('/api/auth/telegram-widget', { method: 'POST', body: JSON.stringify({ user }) });
    token = d.token; localStorage.setItem('token', token); me = d.user;
    toast(lang === 'my' ? '✅ Telegram နဲ့ ဝင်ပြီးပါပြီ' : '✅ Logged in with Telegram');
    updateAuthBar(); render();
  } catch (e) { toast(lang === 'my' ? 'Login မအောင်မြင်ပါ' : 'Login failed'); }
};
window.logout = () => {
  token = ''; me = null;
  localStorage.removeItem('token'); sessionStorage.removeItem('token');
  toast(lang === 'my' ? 'ထွက်ပြီးပါပြီ' : 'Logged out');
  updateAuthBar(); render();
};
window.go = v => { view = v; window.scrollTo({ top: 0, behavior: 'smooth' }); render(); };
window.copyText = async s => { try { await navigator.clipboard.writeText(s); } catch (e) {} toast(t('copied')); };
window.setCategory = c => { category = c; filter = c; view = 'list'; window.scrollTo(0, 0); render(); };
window.setFilter = f => { filter = f; render(); };
window.doSearch = fromId => {
  const el = document.getElementById(fromId);
  query = el ? el.value.trim() : '';
  view = 'list'; window.scrollTo(0, 0); render();
};
function searchBar(id) {
  return `<div class="searchbar"><span class="ic">🔍</span>
    <input id="${id}" placeholder="${t('searchPh')}" value="${esc(query)}" autocomplete="off"
      onkeydown="if(event.key==='Enter')doSearch('${id}')">
    <button class="go-btn" onclick="doSearch('${id}')" aria-label="search">⚙️</button></div>`;
}
function filteredPlans() {
  let plans = config.plans.slice();
  if (filter !== 'all') plans = plans.filter(p => p.type === filter);
  if (query) {
    const q = query.toLowerCase();
    plans = plans.filter(p => (p.labelMy + ' ' + p.labelEn + ' ' + p.type + ' ' + (p.noteMy || '') + ' ' + (p.noteEn || '') + ' ' + (p.search || '') + ' ' + p.price).toLowerCase().includes(q));
  }
  return plans;
}
// ---------- product card ----------
function planCard(p, i) {
  const badge = BADGES[p.id];
  const per = Math.round(p.price / p.months);
  const label = lang === 'my' ? p.labelMy : p.labelEn;
  return `<div class="card ${p.type === 'gift' ? 'gift' : ''}" style="animation-delay:${i * 60}ms">
    ${badge ? `<span class="ribbon ${badge === 'best' ? 'violet' : ''}">${t(badge)}</span>` : ''}
    <div class="visual" onclick="openDetail('${p.id}')">${planIcon(p)}<span class="dur">${esc(t(p.type))}</span></div>
    <div class="body">
      <h3 onclick="openDetail('${p.id}')">${planIcon(p)} ${esc(label)}</h3>
      ${p.type === 'mlbb' ? `<div class="permonth">🎮 Mobile Legends</div>` : p.type === 'pubg' ? `<div class="permonth">🪖 PUBG Mobile</div>` : p.type === 'smm' ? `<div class="permonth">🚀 SMM Boost</div>` : `<div class="permonth">≈ ${per.toLocaleString()} MMK ${t('perMonth')}</div>`}
      <div class="boostline">${esc(planNote(p))}</div>
      ${p.type === 'vpn' ? `<div class="vpn-notice">${t('vpnNotice')}</div>
      <a class="btn gold vpn-btn" href="${AYANTAN_URL}" target="_blank" rel="noopener">${t('vpnBtn')} →</a>` : p.type === 'smm' && !smmOn() ? `<div class="vpn-notice">🚀 ${esc(smmNotice())}</div>
      <div class="price-row"><div class="price">${p.price.toLocaleString()} <small>MMK</small></div></div>` : `<div class="price-row">
        <div class="price">${p.price.toLocaleString()} <small>MMK</small></div>
        <button class="cart-circle" onclick="addToCart('${p.id}')" aria-label="add to cart">🛒</button>
      </div>`}
    </div>
  </div>`;
}
const gridOrEmpty = plans => plans.length
  ? `<div class="grid">${plans.map(planCard).join('')}</div>`
  : `<div class="empty"><span class="ic">🔍</span>${t('noResults')}<br><span class="muted">${t('noResultsSub')}</span></div>`;
// ---------- OTHER SERVICES (contact-only: names only, no prices, no cart/order) ----------
const CONTACT_SERVICES = [
  { icon: '💵', my: 'USDT အဝယ်', en: 'Buy USDT' },
  { icon: '💵', my: 'PayPal အဝယ်', en: 'Buy PayPal' },
  { icon: '🪙', my: 'TON (GRAM) အဝယ်', en: 'Buy TON (GRAM)' },
  { icon: '⭐', my: 'Telegram Stars အဝယ်', en: 'Buy Telegram Stars' },
  { icon: '📱', my: 'Telegram Account', en: 'Telegram Account' },
];
function contactServiceCard(svc, i) {
  const name = lang === 'my' ? svc.my : svc.en;
  return `<div class="card contact-card" style="animation-delay:${i * 60}ms">
    <span class="ribbon violet">CONTACT ONLY</span>
    <div class="visual contact-visual">${svc.icon}</div>
    <div class="body">
      <h3>${svc.icon} ${esc(name)}</h3>
      <div class="boostline">${t('contactOnly')}</div>
      <a class="btn contact-btn" href="https://t.me/player00h" target="_blank" rel="noopener">💬 ${t('contact')}</a>
    </div>
  </div>`;
}
function filteredContactServices() {
  if (!query) return CONTACT_SERVICES;
  const q = query.toLowerCase();
  return CONTACT_SERVICES.filter(svc => (svc.my + ' ' + svc.en).toLowerCase().includes(q));
}
function contactServicesSection() {
  const svcs = filteredContactServices();
  if (!svcs.length) return '';
  return `<section class="sec">
    <div class="sec-head"><div><h2>💬 ${t('other-services')}</h2><p class="sub">${t('contactOnlySub')}</p></div></div>
    <div class="grid">${svcs.map(contactServiceCard).join('')}</div>
  </section>`;
}
// ---------- REVIEWS (real, delivered orders only, admin approved) ----------
const starsHtml = (rating, size) => `<span class="stars" ${size ? `style="font-size:${size}px"` : ''}>${'★'.repeat(Math.round(rating))}${'☆'.repeat(5 - Math.round(rating))}</span>`;
function reviewCard(r) {
  return `<div class="review-card">
    <div class="row"><b>${esc(r.displayName || 'Customer')}</b><span class="verified">${t('verifiedBuyer')}</span></div>
    <div>${starsHtml(r.rating)} <b>${r.rating}/5</b> <span class="muted">· ⭐ ${esc(r.planLabel || '')} · ${new Date(r.createdAt).toLocaleDateString()}</span></div>
    <p>${esc(r.text)}</p></div>`;
}
function reviewsSection(data) {
  if (!data) return `<section class="sec"><h2>⭐ ${t('reviews')}</h2><div class="skel" style="height:120px;margin-top:16px"></div></section>`;
  const { reviews, summary } = data;
  return `<section class="sec">
    <div class="sec-head"><div><h2>⭐ ${t('reviews')}</h2><p class="sub">${t('reviewsSub')}</p></div>
    ${summary.count ? `<div class="review-avg">${starsHtml(summary.average, 20)}<b>${summary.average}/5</b><span>${summary.count} ${t('reviewCount')}</span></div>` : ''}</div>
    ${reviews.length ? `<div class="review-list">${reviews.map(reviewCard).join('')}</div>`
      : `<div class="empty"><span class="ic">⭐</span>${t('noReviews')}<br><span class="muted">${t('noReviewsSub')}</span></div>`}
  </section>`;
}
async function loadReviews(planId) {
  try {
    const d = await api('/api/reviews' + (planId ? '?planId=' + encodeURIComponent(planId) : ''));
    if (planId) { if (detailPlan && detailPlan.id === planId) { detailReviews = d; if (view === 'detail') render(); } }
    else { homeReviews = d; if (view === 'home') render(); }
  } catch (e) {}
}
window.pickRating = (orderId, n) => { reviewRating[orderId] = n; document.querySelectorAll(`[data-rating-for="${orderId}"] button`).forEach((b, i) => b.classList.toggle('on', i < n)); };
window.submitReview = async (orderId, code, phone) => {
  const rating = reviewRating[orderId] || 0;
  const textEl = document.getElementById('review-text-' + orderId);
  const text = textEl ? textEl.value.trim() : '';
  if (!rating) return toast(t('needRating'));
  if (text.length < 2) return toast(t('needReviewText'));
  try {
    if (code) await api('/api/web/reviews', { method: 'POST', body: JSON.stringify({ code, phone, rating, text }) });
    else await api('/api/reviews', { method: 'POST', body: JSON.stringify({ orderId, rating, text }) });
    toast(t('reviewThanks')); render();
  } catch (e) { toast(e.message); }
};
function reviewBlock(o, guest) {
  if (o.status !== 'DELIVERED') return '';
  if (o.review) return `<div class="review-state">${starsHtml(o.review.rating)} <b>${o.review.rating}/5</b>
    <span class="muted">“${esc(o.review.text)}”</span><br><span class="muted">${o.review.status === 'APPROVED' ? t('reviewApproved') : o.review.status === 'REJECTED' ? t('reviewRejected') : t('reviewPending')}</span></div>`;
  const code = guest ? (guest.code || '') : '';
  const phone = guest ? (guest.phone || '') : '';
  return `<div class="review-form"><b>⭐ ${t('writeReview')}</b>
    <div class="rating-pick" data-rating-for="${o.id}">${[1,2,3,4,5].map(n =>
      `<button type="button" onclick="pickRating('${o.id}',${n})" aria-label="${n} stars">★</button>`).join('')}</div>
    <textarea id="review-text-${o.id}" rows="3" maxlength="500" placeholder="${t('reviewPh')}"></textarea>
    <button class="btn gold" onclick="submitReview('${o.id}','${esc(code)}','${esc(phone)}')">${t('submitReview')}</button></div>`;
}
// ---------- ABOUT / PRICING NOTICE (Burmese + English, polite tone) ----------
window.goFaq = () => {
  view = 'home'; render();
  setTimeout(() => { const el = document.getElementById('faq'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
};
window.goAbout = () => {
  view = 'home'; render();
  setTimeout(() => { const el = document.getElementById('about-store'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
};
function aboutSection() {
  return `<section class="sec about-store" id="about-store">
    <div class="about-card">
      <div class="about-icon">ℹ️</div>
      <h2>ကျွန်တော်တို့ ဆိုင်အကြောင်း / About Our Store</h2>
      <p>ကျွန်တော်တို့ Web App နှင့် Bot သည် resale ဆိုင် မဟုတ်ပါ။ ဈေးနှုန်း ကွာခြားရခြင်းမှာ reseller များက နေ့စဉ် လူရာပေါင်းများစွာကို အမြတ်အနည်းငယ်ဖြင့် ရောင်းချနိုင်သောကြောင့် ဖြစ်ပါသည်။ ကျွန်တော်တို့ကတော့ ယုံကြည်ရသော customer အနည်းငယ်ကိုသာ ဂရုတစိုက် ဝန်ဆောင်မှုပေးသောကြောင့် resale ဈေးနှုန်းများ မပေးနိုင်ပါ။ ဈေးနှုန်း မသင့်တော်ဟု ထင်ပါက အခြားဆိုင်များကို လွတ်လပ်စွာ ကြည့်ရှုနိုင်ပါသည်။ နားလည်ပေးသည့်အတွက် ကျေးဇူးတင်ပါသည်။</p>
      <p class="about-en">Our Web App and Bot are not a resale shop. Prices may differ because resellers can sell to hundreds of people every day with very small profit margins. We serve a small, trusted clientele with care, so we cannot offer resale prices. If our prices do not suit you, please feel free to look elsewhere. Thank you for your understanding.</p>
    </div>
  </section>`;
}

// ---------- FAQ + HOW-TO-BUY GUIDE (Burmese / English) ----------
const FAQ_ITEMS = [
  { qMy:'ဘယ်လိုဝယ်ရမလဲ?', aMy:'Plan ရွေးပြီး Cart ထဲထည့်ပါ။ ပြီးရင် Telegram Premium ရမည့်သူ Username (MLBB ဆိုရင် MLBB ID + Server ID) ထည့်ပြီး KBZPay / WavePay / AYA Pay တစ်ခုခုနဲ့ ငွေလွှဲကာ Screenshot တင်ပြီး အော်ဒါ အတည်ပြုလိုက်ပါ။',
    qEn:'How do I buy?', aEn:'Choose a plan and add it to cart. Enter the recipient username (MLBB ID + Server ID for game items), pay via KBZPay / WavePay / AYA Pay, upload the screenshot and place your order.' },
  { qMy:'ဆိုင်ဖွင့်ချိန် ဘယ်အချိန်လဲ?', aMy:'ဆိုင်အမြဲဖွင့်ပါသည် (Always Open) — ၂၄ နာရီ အချိန်မရွေး အော်ဒါတင်နိုင်ပါသည်။ ငွေလွှဲ စစ်ဆေးအတည်ပြုပြီးတာနဲ့ ပို့ပေးပါမည်။',
    qEn:'What are the opening hours?', aEn:'We are Always Open — you can order anytime, 24 hours. Delivery follows payment verification.' },
  { qMy:'ငွေပေးချေနည်း ဘာတွေရှိလဲ?', aMy:'KBZPay, WavePay နှင့် AYA Pay ဖြင့် ပေးချေနိုင်ပါသည်။ Checkout မှာ အကောင့်နံပါတ်နဲ့ အမည်ကို Copy ယူနိုင်ပါသည်။ ငွေလွှဲပြီးရင် Screenshot မဖြစ်မနေ တင်ပေးပါ။',
    qEn:'How can I pay?', aEn:'KBZPay, WavePay and AYA Pay. You can copy the account number at checkout. Please always upload your payment screenshot.' },
  { qMy:'Login လိုအပ်လား?', aMy:'ဆိုင်ထဲ ဝင်ရန် Telegram နဲ့ Login အရင် ဝင်ရပါမည်။ Telegram Premium ထည့်ပေးရန် Username ပဲ လိုအပ်ပြီး Password ကို မည်သူ့ကိုမျှ မပေးပါနှင့်။',
    qEn:'Do I need to log in?', aEn:'You must log in with Telegram to enter the store. Telegram Premium only needs your username — never share your password with anyone.' },
  { qMy:'MLBB Diamond ဝယ်ရင် ဘာလိုအပ်လဲ?', aMy:'MLBB ID နဲ့ Server ID လိုအပ်ပါသည် (ဥပမာ 12345678 (1234))။ ID မှားရင် Diamond မှားဝင်နိုင်တာမို့ သေချာစစ်ပြီးမှ အော်ဒါတင်ပါ။',
    qEn:'What do I need for MLBB Diamonds?', aEn:'Your MLBB ID and Server ID (e.g. 12345678 (1234)). Please double-check — diamonds go to the ID you enter.' },
  { qMy:'PUBG UC ဝယ်ရင် ဘာလိုအပ်လဲ?', aMy:'PUBG Player ID (ကိန်းဂဏန်းသာ) လိုအပ်ပါသည်။ ID မှားရင် UC မှားဝင်နိုင်တာမို့ သေချာစစ်ပြီးမှ အော်ဒါတင်ပါ။',
    qEn:'What do I need for PUBG UC?', aEn:'Your PUBG Player ID (digits only). Please double-check — UC goes to the ID you enter.' },
  { qMy:'အော်ဒါအခြေအနေ ဘယ်လိုစစ်ရမလဲ?', aMy:'Login ဝင်ပြီး အော်ဒါများ (My Orders) ထဲမှာ ကြည့်နိုင်ပြီး အခြေအနေ ပြောင်းတိုင်း Bot က အကြောင်းကြားပေးပါမည်။',
    qEn:'How do I track my order?', aEn:'Log in and check My Orders — the bot also notifies you on every status change.' },
  { qMy:'ဈေးနှုန်းတွေ ပြောင်းနိုင်လား?', aMy:'ဈေးနှုန်းများ အတက်အကျ ရှိနိုင်ပါသည်။ အော်ဒါတင်ချိန်က ဈေးနှုန်းအတိုင်းပဲ ပေးချေရပါမည်။',
    qEn:'Can prices change?', aEn:'Prices may change. You pay the price shown when you place your order.' },
  { qMy:'အကူအညီလိုရင် ဘယ်လိုဆက်သွယ်ရမလဲ?', aMy:'@player00h ကို Telegram ကနေ တိုက်ရိုက် ဆက်သွယ်နိုင်ပါသည်။ အော်ဒါနဲ့ ပတ်သက်ရင် Order Code လေး ပြောပေးပါ။',
    qEn:'How do I get help?', aEn:'Message @player00h on Telegram. For order questions, please include your order code.' },
];
function faqSection() {
  return `<section class="sec" id="faq">
    <div class="sec-head"><div><h2>❓ ${t('faq')}</h2><p class="sub">${t('faqSub')}</p></div></div>
    <div class="faq-list">${FAQ_ITEMS.map((f, i) => `
      <details class="faq-item" ${i === 0 ? 'open' : ''}>
        <summary>${esc(lang === 'my' ? f.qMy : f.qEn)}<span class="faq-arrow">▾</span></summary>
        <p>${esc(lang === 'my' ? f.aMy : f.aEn)}</p>
      </details>`).join('')}
    </div>
  </section>`;
}
function guideSection() {
  const stepsMy = [
    ['၁', 'Plan ရွေးပါ', 'ကြိုက်တဲ့ Telegram Premium / Stars / MLBB package ကို ရွေးပြီး Cart ထဲ ထည့်ပါ။ အသေးစိတ်ကို Product နှိပ်ပြီး ကြည့်နိုင်ပါသည်။'],
    ['၂', 'အချက်အလက် ထည့်ပါ', 'Telegram Premium ရမည့်သူ Telegram Username ထည့်ပါ။ MLBB ဆိုရင် MLBB ID + Server ID (ဥပမာ 12345678 (1234)) ထည့်ပါ။'],
    ['၃', 'ငွေလွှဲပြီး Screenshot တင်ပါ', 'KBZPay / WavePay / AYA Pay တစ်ခုခုကို ရွေးပြီး နံပါတ်ကို Copy ယူကာ ငွေလွှဲပါ။ ပြီးရင် Screenshot တင်ပြီး အော်ဒါ အတည်ပြုပါ။'],
    ['၄', 'Order Code သိမ်းပြီး စောင့်ပါ', 'အော်ဒါတင်ပြီးရင် Order Code ရပါမည် — သိမ်းထားပါ။ ငွေလွှဲ စစ်ဆေးအတည်ပြုပြီး ပို့ပေးပြီးတာနဲ့ အခြေအနေ ပြောင်းလဲသွားပါမည်။ Bot ကလည်း အကြောင်းကြားပေးပါမည်။'],
  ];
  const stepsEn = [
    ['1', 'Choose a plan', 'Pick a Telegram Premium / Stars / MLBB package and add it to cart. Tap a product for details.'],
    ['2', 'Enter your details', 'Enter the recipient Telegram username, or MLBB ID + Server ID (e.g. 12345678 (1234)) for game items.'],
    ['3', 'Pay & upload screenshot', 'Choose KBZPay / WavePay / AYA Pay, copy the number, pay, then upload the screenshot and place your order.'],
    ['4', 'Keep your order code', 'Save the order code you receive. Once payment is verified and delivered, your status updates and the bot notifies you.'],
  ];
  const steps = lang === 'my' ? stepsMy : stepsEn;
  return `<section class="sec" id="guide">
    <div class="sec-head"><div><h2>📖 ${t('guide')}</h2><p class="sub">${t('guideSub')}</p></div></div>
    <div class="guide-steps">${steps.map(([n, title, body]) => `
      <div class="guide-step"><div class="guide-n">${n}</div><div><h4>${esc(title)}</h4><p>${esc(body)}</p></div></div>`).join('')}
    </div>
  </section>`;
}
function alwaysOpenBanner() {
  return `<div class="always-open" role="status"><span class="open-dot"></span>
    <div><b>${t('alwaysOpen')}</b><small>${t('alwaysOpenSub')}</small></div>
    <a href="https://t.me/player00h" target="_blank" rel="noopener">💬 @player00h</a></div>`;
}

// ---------- GAME TOP-UP price lists (home first screen) ----------
function priceRow(p) {
  const label = lang === 'my' ? p.labelMy : p.labelEn;
  return `<button class="price-row-item" onclick="addToCart('${p.id}')" title="${t('tapAdd')}">
    <span class="pr-label">${esc(label)}</span>
    <span class="pr-price">${p.price.toLocaleString()} <small>MMK</small></span>
    <span class="pr-add" aria-hidden="true">+</span></button>`;
}
function gameTopUpSection() {
  const uc = config.plans.filter(x => x.type === 'pubg');
  const dia = config.plans.filter(x => x.type === 'mlbb');
  return `<section class="sec game-first" id="game-topup">
    <div class="sec-head"><div><div class="eyebrow-gold">GAME TOP-UP</div>
    <h2>${t('gameTopUp')}</h2><p class="sub">${t('gameTopUpSub')}</p></div></div>
    <div class="game-cols">
      <div class="price-panel"><div class="price-panel-head"><span>🪖</span><h3>${t('ucPrices')}</h3>
        <button class="seeall" onclick="setCategory('pubg')">${t('seeAll')}</button></div>
        <div class="price-list">${uc.map(priceRow).join('')}</div></div>
      <div class="price-panel"><div class="price-panel-head"><span>🎮</span><h3>${t('diaPrices')}</h3>
        <button class="seeall" onclick="setCategory('mlbb')">${t('seeAll')}</button></div>
        <div class="price-list">${dia.map(priceRow).join('')}</div></div>
    </div>
    <p class="hint">⚠️ ${t('priceNote')} · KBZPay · WavePay · AYA Pay</p>
  </section>`;
}
function stickyCartBar() {
  const n = cartCount(); if (!n) return '';
  return `<button class="sticky-cart" onclick="go('cart')"><span>🛒 ${n} ${t('items')}</span><b>${cartTotal().toLocaleString()} MMK →</b></button>`;
}
// ---------- HOME (wireframe: search, hero, category circles, 2-col grid, bottom nav) ----------
function renderHome() {
  const featured = ['premium-mmk-3m', 'premium-mmk-1y', 'mlbb-weekly-pass', 'pubg-uc-660', 'stars-100', 'gemini-pro-6m', 'gift-3m'];
  const plans = featured.map(id => planById(id)).filter(Boolean);
  return `<main class="wrap">
  ${searchBar('home-search')}
  ${gameTopUpSection()}
  ${alwaysOpenBanner()}
  <section class="sec">
    <div class="sec-head"><div><h2>${t('categories')}</h2></div></div>
    <div class="cats">${CATS.map(([c, ic, key]) =>
      `<button class="cat ${category === c ? 'active' : ''}" onclick="setCategory('${c}')">
        <span class="circle">${ic}</span>${t(key)}</button>`).join('')}</div>
  </section>
  <section class="sec">
    <div class="sec-head"><div><h2>${t('trending')}</h2><p class="sub">${t('plansSub')}</p></div>
    <button class="seeall" onclick="setFilter('all');go('list')">${t('seeAll')}</button></div>
    ${gridOrEmpty(plans)}
  </section>
  <section class="promo">
    <span class="bigstar">👑</span>
    <div class="eyebrow">${t('promoEyebrow')}</div>
    <h2>${t('promoTitle')}</h2>
    <p>${t('promoSub')}</p>
    <button class="shopnow" onclick="setCategory('premium-mmk')">${t('explore')} <span class="arr">→</span></button>
  </section>
  ${contactServicesSection()}
  ${reviewsSection(homeReviews)}
  <section class="sec">
    <h2>${t('how')}</h2><p class="sub">${t('howSub')}</p>
    <div class="steps">
      <div class="step"><div class="n">1</div><h4>${t('s1t')}</h4><p>${t('s1p')}</p></div>
      <div class="step"><div class="n">2</div><h4>${t('s2t')}</h4><p>${t('s2p')}</p></div>
      <div class="step"><div class="n">3</div><h4>${t('s3t')}</h4><p>${t('s3p')}</p></div>
    </div>
  </section>
  ${guideSection()}
  ${faqSection()}
  ${aboutSection()}
  <p class="hint" style="text-align:center">⚠️ ${t('priceNote')}</p>
  <footer><a href="#faq" onclick="goFaq();return false">❓ FAQ</a> · <a href="#about-store" onclick="goAbout();return false">ကျွန်တော်တို့ ဆိုင်အကြောင်း / About Our Store</a><br>${t('contact')}: <a href="https://t.me/player00h">@player00h</a> · <a href="https://t.me/h_premiumstorebot">@h_premiumstorebot</a><br>${t('footer')}</footer>
  ${stickyCartBar()}
  </main>`;
}
// ---------- PRODUCT LIST (wireframe: search, filter chips, 2-col grid) ----------
function renderList() {
  const contactOnly = filter === 'other-services';
  const plans = contactOnly ? [] : filteredPlans();
  const svcs = contactOnly || filter === 'all' ? filteredContactServices() : [];
  const count = contactOnly ? svcs.length : plans.length;
  const chips = [['all', t('all')], ...CATS.map(([c, ic, key]) => [c, ic + ' ' + t(key)])];
  return `<main class="wrap">
  ${searchBar('list-search')}
  <section class="sec" style="margin-top:22px">
    <div class="sec-head"><div><h2>${contactOnly ? '💬 ' + t('other-services') : t('productList')}</h2>
    <p class="sub">${count} ${t('results')}${query ? ` · “${esc(query)}”` : ''}${contactOnly ? ' · ' + t('contactOnlySub') : ''}</p></div></div>
    <div class="chips">${chips.map(([f, l]) =>
      `<button class="chip ${filter === f ? 'active' : ''}" onclick="setFilter('${f}')">${l}</button>`).join('')}</div>
    ${contactOnly
      ? (svcs.length ? `<div class="grid">${svcs.map(contactServiceCard).join('')}</div>`
        : `<div class="empty"><span class="ic">🔍</span>${t('noResults')}<br><span class="muted">${t('noResultsSub')}</span></div>`)
      : gridOrEmpty(plans)}
  </section>
  ${!contactOnly && filter === 'all' ? contactServicesSection() : ''}
  <footer><a href="#about-store" onclick="goAbout();return false">ကျွန်တော်တို့ ဆိုင်အကြောင်း / About Our Store</a><br>${t('footer')}</footer>
  </main>`;
}
// ---------- PRODUCT DETAILS (wireframe: large visual, title/price/features, duration chips, buy) ----------
window.openDetail = id => { detailPlan = planById(id); detailReviews = null; view = 'detail'; window.scrollTo(0, 0); render(); loadReviews(id); };
function renderDetail() {
  const p = detailPlan;
  const label = lang === 'my' ? p.labelMy : p.labelEn;
  const per = Math.round(p.price / p.months);
  const siblings = config.plans.filter(x => x.type === p.type);
  const badge = BADGES[p.id];
  return `<main class="wrap narrow">
  <button class="backbtn" onclick="go('list')">← ${t('back')}</button>
  <div class="detail-visual ${p.type === 'gift' ? 'gift' : ''}">
    ${badge ? `<span class="ribbon ${badge === 'best' ? 'violet' : ''}">${t(badge)}</span>` : ''}
    <span class="floatstar">${planIcon(p)}</span>
    <span class="dur">${esc(label)}</span>
  </div>
  <div class="panel detail-panel">
    <h1>${planIcon(p)} ${esc(label)}</h1>
    <p class="muted" style="margin:8px 0 0">${esc(planNote(p))}</p>
    <p class="muted" style="margin:4px 0 0">⚠️ ${t('priceNote')}</p>
    <div class="detail-price"><span class="amount">${p.price.toLocaleString()} MMK</span>
    ${p.type === 'mlbb' ? '<span class="per">🎮 Mobile Legends</span>' : p.type === 'pubg' ? '<span class="per">🪖 PUBG Mobile</span>' : p.type === 'smm' ? '<span class="per">🚀 SMM Boost</span>' : `<span class="per">≈ ${per.toLocaleString()} MMK ${t('perMonth')}</span>`}</div>
    <ul class="feat-lines">
      ${p.type === 'smm' ? `<li><span class="fic">🔗</span>${t('smmLink')}</li>
      <li><span class="fic">⚠️</span>${t('smmWarn')}</li>` : p.type === 'pubg' ? `<li><span class="fic">🪖</span>${t('pubgF1')}</li>
      <li><span class="fic">⚠️</span>${t('gameF2')}</li>` : p.type === 'mlbb' ? `<li><span class="fic">🎮</span>${t('gameF1')}</li>
      <li><span class="fic">⚠️</span>${t('gameF2')}</li>` : `<li><span class="fic">🚀</span>${t('f1')}</li>
      <li><span class="fic">📸</span>${t('f4')}</li>`}
      <li><span class="fic">🛡️</span>${t('f2')}</li>
      <li><span class="fic">⚡</span>${t('f3')}</li>
      <li><span class="fic">💳</span>KBZPay · WavePay · AYA Pay</li>
    </ul>
    <label>${p.type === 'mlbb' || p.type === 'pubg' || p.type === 'smm' ? t('pkg') : t('duration')}</label>
    <div class="dur-chips">${siblings.map(x =>
      `<button class="dur-chip ${x.id === p.id ? 'active' : ''}" onclick="openDetail('${x.id}')">
        ${esc(lang === 'my' ? x.labelMy : x.labelEn)}<small>${x.price.toLocaleString()} MMK</small></button>`).join('')}</div>
    ${p.type === 'vpn' ? `<div class="vpn-notice">${t('vpnNotice')}</div>
    <a class="btn gold vpn-btn" href="${AYANTAN_URL}" target="_blank" rel="noopener">${t('vpnBtn')} →</a>` : p.type === 'smm' && !smmOn() ? `<div class="vpn-notice">🚀 ${esc(smmNotice())}</div>` : `<div class="detail-acts">
      <button class="btn ghost" onclick="addToCart('${p.id}')">🛒 ${t('addCart')}</button>
      <button class="btn gold" onclick="addToCart('${p.id}',true)">${t('buy')} →</button>
    </div>`}
    <p class="hint">${t('contact')}: <a href="https://t.me/player00h">@player00h</a></p>
  </div>
  ${reviewsSection(detailReviews)}
  </main>`;
}
// ---------- CART + CHECKOUT (wireframe: list rows, totals, checkout form) ----------
function renderCart() {
  if (!cart.length) {
    return `<main class="wrap narrow">
    <section class="sec" style="margin-top:6px"><h2>${t('cartTitle')}</h2></section>
    <div class="empty"><span class="ic">🛒</span>${t('cartEmpty')}<br><span class="muted">${t('cartEmptySub')}</span>
    <button class="btn" onclick="go('list')">⭐ ${t('plans')}</button></div></main>`;
  }
  const guest = !me;
  const rows = cart.map(i => {
    const p = planById(i.planId);
    if (!p) return '';
    const label = lang === 'my' ? p.labelMy : p.labelEn;
    return `<div class="cart-row ${p.type === 'gift' ? 'gift' : ''}">
      <div class="thumb">${planIcon(p)}</div>
      <div class="info"><b>${esc(label)}</b>
        <div class="muted">${p.price.toLocaleString()} MMK · ${esc(planNote(p))}</div>
        <div class="qty"><button onclick="setQty('${p.id}',-1)">−</button><b>${i.qty}</b>
        <button onclick="setQty('${p.id}',1)">+</button></div>
      </div>
      <div><div class="line-price">${(p.price * i.qty).toLocaleString()}<br><small class="muted">MMK</small></div>
      <button class="remove" onclick="removeFromCart('${p.id}')">🗑 ${t('remove')}</button></div>
    </div>`;
  }).join('');
  return `<main class="wrap narrow">
  <section class="sec" style="margin-top:6px"><h2>${t('cartTitle')}</h2>
  <p class="sub">${cartCount()} ${t('items')}</p></section>
  ${rows}
  <div class="totals">
    <div class="trow"><span>${t('subtotal')} (${cartCount()} ${t('items')})</span><span>${cartTotal().toLocaleString()} MMK</span></div>
    <div class="trow grand"><span>${t('total')}</span><b>${cartTotal().toLocaleString()} MMK</b></div>
  </div>
  <div class="panel" style="margin-top:18px">
    <h2 style="margin:0;font-size:21px">🧾 ${t('checkout')}</h2>
    ${cart.some(i => { const p = planById(i.planId); return p && p.type !== 'mlbb' && p.type !== 'pubg' && p.type !== 'smm'; }) ? `<label>${t('recipient')}</label>
    <input id="recipient" placeholder="@username" autocomplete="off" value="${esc(me && me.username ? '@' + me.username : '')}">` : ''}
    ${cart.some(i => { const p = planById(i.planId); return p && p.type === 'mlbb'; }) ? `<label>🎮 ${t('mlbbId')}</label>
    <input id="mlbb-id" placeholder="12345678 (1234)" inputmode="numeric" autocomplete="off">` : ''}
    ${cart.some(i => { const p = planById(i.planId); return p && p.type === 'pubg'; }) ? `<label>🪖 ${t('pubgId')}</label>
    <input id="pubg-id" placeholder="5123456789" inputmode="numeric" autocomplete="off">` : ''}
    ${cart.some(i => { const p = planById(i.planId); return p && p.type === 'smm'; }) ? `<label>🚀 ${t('smmLink')}</label>
    <input id="smm-link" placeholder="https://t.me/channel/123" autocomplete="off">
    <p class="hint">${t('smmWarn')}</p>` : ''}
    <label>${t('phone')} (${lang === 'my' ? 'မထည့်လည်း ရသည်' : 'optional'})</label><input id="phone" placeholder="09xxxxxxxxx" inputmode="tel" autocomplete="tel">
    <label>${t('payMethod')}</label>
    <div class="payopts">${config.payments.map(x =>
      `<button type="button" class="payopt ${payMethod === x.id ? 'active' : ''}" data-pay="${x.id}" onclick="setPay('${x.id}')">${x.name}<small>${x.number}</small></button>`).join('')}</div>
    <div id="payinfo"></div>
    <label>${t('shot')}</label>
    <div class="drop" id="drop"><span class="ic">📸</span><div>${t('shotHint')}</div>
    <input type="file" id="shotfile" accept="image/jpeg,image/png,image/webp" hidden></div>
    <div id="shotpreview">${screenshot ? `<img class="shot" src="${screenshot}" alt="screenshot">` : ''}</div>
    <div class="summary"><span>${t('total')}</span><b>${cartTotal().toLocaleString()} MMK</b></div>
    <button class="btn gold" id="submitbtn" onclick="submitOrder()">${t('submit')} →</button>
    <button class="btn ghost" onclick="go('list')">← ${t('continueShop')}</button>
    <p class="hint">${t('contact')}: <a href="https://t.me/player00h">@player00h</a></p>
  </div>
  </main>`;
}
window.setPay = id => {
  payMethod = id;
  document.querySelectorAll('.payopt').forEach(el => el.classList.toggle('active', el.dataset.pay === id));
  renderPayInfo();
};
function renderPayInfo() {
  const el = $('#payinfo'); if (!el) return;
  const x = config.payments.find(y => y.id === payMethod);
  el.innerHTML = `<div class="payinfo"><div>
    <div class="muted">${x.name} · ${t('accountName')}: ${esc(x.accountName)}</div>
    <div class="num">${x.number}</div></div>
    <button class="copybtn" onclick="copyText('${x.number}')">${t('copy')}</button></div>`;
}
function bindCart() {
  renderPayInfo();
  const drop = $('#drop'), file = $('#shotfile');
  if (!drop) return;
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
  if (submitting || !cart.length) return;
  const recipientEl = $('#recipient');
  const recipient = recipientEl ? recipientEl.value.trim() : '';
  if (recipientEl && !recipient) return toast(t('needUser'));
  const mlbbEl = $('#mlbb-id');
  const mlbbId = mlbbEl ? mlbbEl.value.trim() : '';
  if (mlbbEl && !/^\d{5,15}(?:\s*\(\s*\d{3,6}\s*\)|\s+\d{3,6})$/.test(mlbbId)) return toast(t('needMlbb'));
  const pubgEl = $('#pubg-id');
  const pubgId = pubgEl ? pubgEl.value.trim() : '';
  if (pubgEl && !/^\d{5,15}$/.test(pubgId)) return toast(t('needPubg'));
  const smmEl = $('#smm-link');
  const smmLink = smmEl ? smmEl.value.trim() : '';
  if (smmEl && !/^(https:\/\/[^\s]{4,290}|@?[A-Za-z0-9_.]{3,64})$/.test(smmLink)) return toast(t('needSmm'));
  const phoneEl = $('#phone');
  const phone = phoneEl ? phoneEl.value.trim() : '';
  if (phone && !/^(\+?95|0)9\d{7,11}$/.test(phone.replace(/[\s-]/g, ''))) return toast(t('needPhone'));
  if (!screenshot) return toast(t('needShot'));
  submitting = true;
  const btn = $('#submitbtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
  const units = [];
  cart.forEach(i => { for (let k = 0; k < i.qty; k++) units.push(i.planId); });
  const placed = [];
  try {
    for (const planId of units) {
      const plan = planById(planId);
      const body = { planId, recipient: plan && plan.type === 'mlbb' ? mlbbId : plan && plan.type === 'pubg' ? pubgId : plan && plan.type === 'smm' ? smmLink : recipient, paymentMethod: payMethod, screenshot, ...(phone ? { phone } : {}) };
      const d = await api('/api/orders', { method: 'POST', body: JSON.stringify(body) });
      placed.push(d.order);
    }
    lastOrders = placed;
    cart = []; saveCart(); screenshot = '';
    if (tg && tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');
    view = 'success'; window.scrollTo(0, 0); render();
  } catch (e) {
    // keep unplaced units in cart so nothing is lost / double-charged silently
    const remaining = units.slice(placed.length);
    cart = [];
    remaining.forEach(id => { const f = cart.find(i => i.planId === id); if (f) f.qty++; else cart.push({ planId: id, qty: 1 }); });
    saveCart();
    if (placed.length) { lastOrders = placed; view = 'success'; window.scrollTo(0, 0); render(); }
    else render();
    toast(e.message);
  }
  submitting = false;
};
// ---------- ORDER CONFIRMATION (wireframe: big check circle, code, details card, track) ----------
function renderSuccess() {
  const orders = lastOrders || [];
  const total = orders.reduce((s, o) => s + (o.price || 0), 0);
  const first = orders[0] || {};
  return `<main class="wrap narrow"><div class="panel confirm">
    <div class="checkwrap"><svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-17"/></svg></div>
    <h1>${t('successT')} 🎉</h1>
    <p class="muted">${t('successP')}</p>
    ${orders.filter(o => o.orderCode).map(o =>
      `<div class="codebox"><div class="muted">Order Code · ⭐ ${esc(o.planLabel || '')}</div>
       <div class="code">${esc(o.orderCode)}</div>
       <button class="btn ghost" style="margin-top:0" onclick="copyText('${esc(o.orderCode)}')">${t('copy')} Code</button></div>`).join('')}
    <div class="details-card">
      ${orders.map(o => `<div class="drow"><span>⭐ ${esc(o.planLabel || '')}</span><b>${(o.price || 0).toLocaleString()} MMK</b></div>`).join('')}
      <div class="drow"><span>${/^\d+ \(\d+\)$/.test(String(first.recipient || '')) ? '🎮 MLBB ID' : /^\d{5,15}$/.test(String(first.recipient || '')) ? '🪖 PUBG Player ID' : t('recipient')}</span><b>${esc(recipientDisplay(first.recipient))}</b></div>
      <div class="drow"><span>${t('payMethod')}</span><b>${esc(first.paymentMethod || '')}</b></div>
      <div class="drow"><span>${t('total')}</span><b>${total.toLocaleString()} MMK</b></div>
      <div class="drow"><span>Status</span><span class="status ${esc(first.status || 'PENDING')}">${statusLabel(first.status || 'PENDING')}</span></div>
    </div>
    <button class="btn" onclick="go('orders')">🧾 ${t('viewOrders')}</button>
    <button class="btn ghost" onclick="go('list')">${t('continueShop')}</button>
  </div></main>`;
}
function saveGuestOrder(code, phone) {
  try {
    const list = JSON.parse(localStorage.getItem('guestOrders') || '[]');
    list.unshift({ code, phone }); localStorage.setItem('guestOrders', JSON.stringify(list.slice(0, 20)));
  } catch (e) {}
}
const statusLabel = s => ({ PENDING: t('pending'), APPROVED: t('approved'), DELIVERED: t('deliveredS'), REJECTED: t('rejected') }[s] || s);
function orderCard(o, admin, guest) {
  return `<div class="order"><div class="row"><b>⭐ ${esc(o.planLabel)}</b><span class="status ${o.status}">${statusLabel(o.status)}</span></div>
  <div class="muted">${o.price.toLocaleString()} MMK · ${esc(recipientDisplay(o.recipient))} · ${esc(o.paymentMethod)}
  ${o.orderCode ? `<br><span class="code">${esc(o.orderCode)}</span>` : ''}
  ${admin ? `<br>${o.source === 'web' ? t('fromWeb') : t('fromTg')}${o.phone ? ' · 📞 ' + esc(o.phone) : ''}` : ''}
  <br>${new Date(o.createdAt).toLocaleString()}</div>
  ${o.adminNote ? `<div class="muted">📝 ${esc(o.adminNote)}</div>` : ''}
  ${admin && o.providerStatus ? `<div class="muted">🚀 SMM: ${esc(o.providerStatus)}${o.providerOrderId ? ' · #' + esc(o.providerOrderId) : ''}${o.providerError ? '<br>❌ ' + esc(o.providerError) : ''}</div>` : ''}
  ${admin && o.screenshot ? `<img class="shot" src="${o.screenshot}" alt="payment screenshot">` : ''}
  ${admin ? `<div class="actions">
    ${o.status === 'PENDING' ? `<button class="btn ok" onclick="setStatus('${o.id}','APPROVED')">${t('approve')}</button><button class="btn danger" onclick="setStatus('${o.id}','REJECTED')">${t('reject')}</button>` : ''}
    ${o.status === 'APPROVED' ? `<button class="btn ok" onclick="setStatus('${o.id}','DELIVERED')">${t('delivered')}</button><button class="btn danger" onclick="setStatus('${o.id}','REJECTED')">${t('reject')}</button>` : ''}
    ${o.status === 'APPROVED' && o.providerStatus === 'FAILED' ? `<button class="btn gold" onclick="smmRetry('${o.id}')">🚀 SMM Retry</button>` : ''}
  </div>` : ''}
  ${admin && o.review ? `<div class="review-state">${starsHtml(o.review.rating)} <span class="muted">“${esc(o.review.text)}” · ${esc(o.review.status)}</span></div>` : ''}
  ${!admin ? reviewBlock(o, guest) : ''}</div>`;
}
async function renderOrders() {
  if (me) {
    const d = await api('/api/orders');
    return `<main class="wrap narrow"><section class="sec" style="margin-top:6px"><h2>🧾 ${t('orders')}</h2></section>
    ${d.orders.length ? d.orders.map(o => orderCard(o)).join('')
      : `<div class="empty"><span class="ic">🧾</span>${t('noOrders')}<br><span class="muted">${t('noOrdersSub')}</span>
         <button class="btn" onclick="go('list')">⭐ ${t('plans')}</button></div>`}</main>`;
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
    $('#lookup-result').innerHTML = orderCard(d.order, false, { code: d.order.orderCode, phone });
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
      cards.push(orderCard(d.order, false, { code: s.code, phone: s.phone }));
    } catch (e) {}
  }
  el.innerHTML = cards.length ? cards.join('') : `<div class="empty"><span class="ic">🧾</span>${t('noOrders')}</div>`;
}
async function renderAdmin() {
  const d = await api('/api/admin/orders');
  let rd = { reviews: [], stats: { pending: 0, approved: 0, rejected: 0, total: 0 } };
  try { rd = await api('/api/admin/reviews'); } catch (e) {}
  const s = d.stats;
  const maint = (config && config.maintenance) || { enabled: false, messageMy: '', messageEn: '' };
  return `<main class="wrap"><section class="sec" style="margin-top:6px"><h2>👑 Admin</h2></section>
  <div class="panel maint-panel">
    <h2 style="margin:0">🛠️ Maintenance Mode <span class="status ${maint.enabled ? 'REJECTED' : 'DELIVERED'}">${maint.enabled ? 'ON' : 'OFF'}</span></h2>
    <p class="muted">${maint.enabled ? 'Regular users see the maintenance screen and cannot order. You (admin) bypass it.' : 'Store is open for everyone.'}</p>
    <label>Message (မြန်မာ)</label><input id="maint-my" value="${esc(maint.messageMy || '')}">
    <label>Message (English)</label><input id="maint-en" value="${esc(maint.messageEn || '')}">
    ${maint.enabled
      ? `<button class="btn ok" onclick="toggleMaintenance(false)">✅ Turn OFF — reopen store</button>`
      : `<button class="btn danger" onclick="toggleMaintenance(true)">🛠️ Turn ON maintenance</button>`}
  </div>
  <div class="stats">
    <div class="stat"><div class="v">${s.pending}</div><div class="l">⏳ Pending</div></div>
    <div class="stat"><div class="v">${s.approved}</div><div class="l">✅ Approved</div></div>
    <div class="stat"><div class="v">${s.delivered}</div><div class="l">⭐ Delivered</div></div>
    <div class="stat"><div class="v">${s.total}</div><div class="l">🧾 Total</div></div>
    <div class="stat"><div class="v">${s.revenueDelivered.toLocaleString()}</div><div class="l">💰 Revenue MMK</div></div>
  </div>
  ${d.orders.length ? d.orders.map(o => orderCard(o, true)).join('') : `<div class="empty"><span class="ic">🧾</span>${t('noOrders')}</div>`}
  <section class="sec"><h2>⭐ ${t('adminReviews')}</h2>
  <p class="sub">⏳ ${rd.stats.pending} pending · ✅ ${rd.stats.approved} approved · ❌ ${rd.stats.rejected} rejected</p></section>
  ${rd.reviews.length ? rd.reviews.map(r => `<div class="review-card admin-review">
    <div class="row"><b>${esc(r.displayName || 'Customer')}</b><span class="status ${r.status === 'APPROVED' ? 'DELIVERED' : r.status === 'REJECTED' ? 'REJECTED' : ''}">${esc(r.status)}</span></div>
    <div>${starsHtml(r.rating)} <b>${r.rating}/5</b> <span class="muted">· ⭐ ${esc(r.planLabel || '')} · ${new Date(r.createdAt).toLocaleString()}</span></div>
    <p>${esc(r.text)}</p>
    <div class="actions">
      ${r.status !== 'APPROVED' ? `<button class="btn ok" onclick="setReviewStatus('${r.id}','APPROVED')">${t('approve')}</button>` : ''}
      ${r.status !== 'REJECTED' ? `<button class="btn danger" onclick="setReviewStatus('${r.id}','REJECTED')">${t('reject')}</button>` : ''}
    </div></div>`).join('')
    : `<div class="empty"><span class="ic">⭐</span>${t('noReviews')}</div>`}
  </main>`;
}
window.setReviewStatus = async (id, status) => {
  try { await api(`/api/admin/reviews/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }); toast('✅ ' + status); homeReviews = null; loadReviews(); render(); }
  catch (e) { toast(e.message); }
};
window.smmRetry = async id => {
  try { const d = await api(`/api/admin/orders/${id}/smm-retry`, { method: 'POST', body: '{}' });
    toast(d.order.providerStatus === 'PLACED' ? '🚀 SMM order placed #' + d.order.providerOrderId : '❌ ' + (d.order.providerError || 'SMM failed')); render(); }
  catch (e) { toast(e.message); }
};
window.setStatus = async (id, status) => {
  try { await api(`/api/admin/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }); toast('✅ ' + status); render(); }
  catch (e) { toast(e.message); }
};
async function render() {
  chrome();
  if (!me) { $('#app').innerHTML = renderLoginGate(); if (!inTelegram) mountLoginWidget('tg-login-gate'); chrome(); return; }
  if (config.maintenance && config.maintenance.enabled && !me.isAdmin) { $('#app').innerHTML = renderMaintenance(); chrome(); return; }
  try {
    $('#app').innerHTML = view === 'home' ? renderHome()
      : view === 'list' ? renderList()
      : view === 'detail' ? renderDetail()
      : view === 'cart' ? renderCart()
      : view === 'success' ? renderSuccess()
      : view === 'orders' ? await renderOrders()
      : await renderAdmin();
    if (view === 'cart') bindCart();
    if (view === 'orders' && !me) loadSavedGuestOrders();
  } catch (e) {
    $('#app').innerHTML = `<main class="wrap narrow"><div class="empty"><span class="ic">⚠️</span>${esc(e.message)}
    <button class="btn" onclick="render()">↻ Retry</button></div></main>`;
  }
  chrome();
}
(async () => {
  try {
    config = await api('/api/config');
    cart = cart.filter(i => { const p = planById(i.planId); return p && p.type !== 'vpn' && !(p.type === 'smm' && !smmOn()) && i.qty > 0; }); saveCart();
    await login(); render(); updateAuthBar(); loadReviews();
  } catch (e) {
    $('#app').innerHTML = `<main class="wrap narrow"><div class="empty"><span class="ic">⭐</span>H-Premium Store<br>${esc(e.message)}</div></main>`;
  }
})();
