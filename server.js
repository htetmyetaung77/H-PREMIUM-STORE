'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const DATABASE_URL = process.env.DATABASE_URL || '';
// On Vercel, fall back to the production deployment URL if WEBAPP_URL is unset.
const WEBAPP_URL = process.env.WEBAPP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '');
const TELEGRAM_LOGIN_DOMAIN = (() => {
  try { return WEBAPP_URL ? new URL(WEBAPP_URL).hostname : 'h-premium-store.vercel.app'; }
  catch { return 'h-premium-store.vercel.app'; }
})();
const SESSION_SECRET = process.env.SESSION_SECRET || BOT_TOKEN || 'dev-only-secret-change-me';
const ADMIN_IDS = new Set((process.env.ADMIN_TELEGRAM_IDS || '8927464164').split(',').map(s => s.trim()).filter(Boolean));
const ALLOW_DEV_AUTH = process.env.ALLOW_DEV_AUTH === 'true' && process.env.NODE_ENV !== 'production';
const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET || '';

const PLANS = [
  { id: 'premium-mmk-3m', type: 'premium-mmk', icon: '💎', labelMy: 'Telegram Premium MMK ၃ လ', labelEn: 'Telegram Premium MMK 3 months', months: 3, price: 70000, noteMy: 'Telegram Premium · Myanmar / Android အတွက်', noteEn: 'Telegram Premium · for Myanmar / Android', search: 'telegram premium mmk myanmar android' },
  { id: 'premium-mmk-6m', type: 'premium-mmk', icon: '💎', labelMy: 'Telegram Premium MMK ၆ လ', labelEn: 'Telegram Premium MMK 6 months', months: 6, price: 95000, noteMy: 'Telegram Premium · Myanmar / Android အတွက်', noteEn: 'Telegram Premium · for Myanmar / Android', search: 'telegram premium mmk myanmar android' },
  { id: 'premium-mmk-1y', type: 'premium-mmk', icon: '💎', labelMy: 'Telegram Premium MMK ၁ နှစ်', labelEn: 'Telegram Premium MMK 1 year', months: 12, price: 170000, noteMy: 'Telegram Premium · Myanmar / Android အတွက်', noteEn: 'Telegram Premium · for Myanmar / Android', search: 'telegram premium mmk myanmar android' },
  { id: 'gift-3m', type: 'gift', icon: '🎁', labelMy: 'Telegram Premium Gift Plan ၃ လ', labelEn: 'Telegram Premium Gift Plan 3 months', months: 3, price: 64000, noteMy: 'Telegram Premium ကို Gift အဖြစ် ပေးပို့နိုင်သည်', noteEn: 'Send Telegram Premium as a gift', search: 'telegram premium gift plan' },
  { id: 'gift-6m', type: 'gift', icon: '🎁', labelMy: 'Telegram Premium Gift Plan ၆ လ', labelEn: 'Telegram Premium Gift Plan 6 months', months: 6, price: 91000, noteMy: 'Telegram Premium ကို Gift အဖြစ် ပေးပို့နိုင်သည်', noteEn: 'Send Telegram Premium as a gift', search: 'telegram premium gift plan' },
  { id: 'gift-1y', type: 'gift', icon: '🎁', labelMy: 'Telegram Premium Gift Plan ၁ နှစ်', labelEn: 'Telegram Premium Gift Plan 1 year', months: 12, price: 163000, noteMy: 'Telegram Premium ကို Gift အဖြစ် ပေးပို့နိုင်သည်', noteEn: 'Send Telegram Premium as a gift', search: 'telegram premium gift plan' },
  { id: 'stars-50', type: 'stars', icon: '⭐', labelMy: 'Telegram Stars 50', labelEn: 'Telegram Stars 50', months: 1, price: 4200, noteMy: 'Telegram Stars အရောင်း', noteEn: 'Telegram Stars for sale', search: 'telegram stars star 50' },
  { id: 'stars-100', type: 'stars', icon: '⭐', labelMy: 'Telegram Stars 100', labelEn: 'Telegram Stars 100', months: 1, price: 8400, noteMy: 'Telegram Stars အရောင်း', noteEn: 'Telegram Stars for sale', search: 'telegram stars star 100' },
  { id: 'gemini-pro-6m', type: 'ai-apps', icon: '🤖', labelMy: 'Gemini Pro ၆ လ', labelEn: 'Gemini Pro 6 months', months: 6, price: 20000, noteMy: 'AI & Apps', noteEn: 'AI & Apps', search: 'gemini pro ai google' },
  { id: 'alight-motion-1y', type: 'ai-apps', icon: '🎬', labelMy: 'Alight Motion ၁ နှစ်', labelEn: 'Alight Motion 1 year', months: 12, price: 5000, noteMy: 'AI & Apps · Video editing app', noteEn: 'AI & Apps · video editing app', search: 'alight motion video editing app' },
  { id: 'express-vpn', type: 'vpn', icon: '🫥', labelMy: 'Express VPN', labelEn: 'Express VPN', months: 1, price: 3000, noteMy: 'VPN service', noteEn: 'VPN service', search: 'express vpn' },
  { id: 'jp-outline', type: 'vpn', icon: '🇯🇵', labelMy: 'JP Outline VPN', labelEn: 'JP Outline VPN', months: 1, price: 4500, noteMy: 'Japan Outline VPN', noteEn: 'Japan Outline VPN', search: 'jp japan outline vpn' },
  { id: 'sg-outline', type: 'vpn', icon: '🇸🇬', labelMy: 'SG Outline VPN', labelEn: 'SG Outline VPN', months: 1, price: 5500, noteMy: 'Singapore Outline VPN', noteEn: 'Singapore Outline VPN', search: 'sg singapore outline vpn' },
  { id: 'mlbb-weekly-pass', type: 'mlbb', icon: '🎮', labelMy: 'MLBB Weekly Pass', labelEn: 'MLBB Weekly Pass', months: 1, price: 7500, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends weekly pass diamond dia' },
  { id: 'mlbb-twilight-pass', type: 'mlbb', icon: '🎮', labelMy: 'MLBB Twilight Pass', labelEn: 'MLBB Twilight Pass', months: 1, price: 35000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends twilight pass diamond dia' },
  { id: 'mlbb-dia-11', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 11 လုံး', labelEn: 'MLBB 11 Diamonds', months: 1, price: 1200, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 11' },
  { id: 'mlbb-dia-22', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 22 လုံး', labelEn: 'MLBB 22 Diamonds', months: 1, price: 2000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 22' },
  { id: 'mlbb-dia-56', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 56 လုံး', labelEn: 'MLBB 56 Diamonds', months: 1, price: 4800, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 56' },
  { id: 'mlbb-dia-86', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 86 လုံး', labelEn: 'MLBB 86 Diamonds', months: 1, price: 6100, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 86' },
  { id: 'mlbb-dia-112', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 112 လုံး', labelEn: 'MLBB 112 Diamonds', months: 1, price: 8900, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 112' },
  { id: 'mlbb-dia-172', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 172 လုံး', labelEn: 'MLBB 172 Diamonds', months: 1, price: 12100, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 172' },
  { id: 'mlbb-dia-257', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 257 လုံး', labelEn: 'MLBB 257 Diamonds', months: 1, price: 17550, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 257' },
  { id: 'mlbb-dia-275', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 275 လုံး', labelEn: 'MLBB 275 Diamonds', months: 1, price: 18700, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 275' },
  { id: 'mlbb-dia-343', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 343 လုံး', labelEn: 'MLBB 343 Diamonds', months: 1, price: 24200, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 343' },
  { id: 'mlbb-dia-429', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 429 လုံး', labelEn: 'MLBB 429 Diamonds', months: 1, price: 29700, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 429' },
  { id: 'mlbb-dia-514', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 514 လုံး', labelEn: 'MLBB 514 Diamonds', months: 1, price: 32000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 514' },
  { id: 'mlbb-dia-565', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 565 လုံး', labelEn: 'MLBB 565 Diamonds', months: 1, price: 38000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 565' },
  { id: 'mlbb-dia-600', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 600 လုံး', labelEn: 'MLBB 600 Diamonds', months: 1, price: 41300, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 600' },
  { id: 'mlbb-dia-706', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 706 လုံး', labelEn: 'MLBB 706 Diamonds', months: 1, price: 47900, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 706' },
  { id: 'mlbb-dia-878', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 878 လုံး', labelEn: 'MLBB 878 Diamonds', months: 1, price: 59400, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 878' },
  { id: 'mlbb-dia-963', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 963 လုံး', labelEn: 'MLBB 963 Diamonds', months: 1, price: 65500, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 963' },
  { id: 'mlbb-dia-1049', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 1050 လုံး', labelEn: 'MLBB 1050 Diamonds', months: 1, price: 71500, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 1050 1049' },
  { id: 'mlbb-dia-1135', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 1135 လုံး', labelEn: 'MLBB 1135 Diamonds', months: 1, price: 77000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 1135' },
  { id: 'mlbb-dia-1412', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 1412 လုံး', labelEn: 'MLBB 1412 Diamonds', months: 1, price: 95200, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 1412' },
  { id: 'mlbb-dia-1584', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 1584 လုံး', labelEn: 'MLBB 1584 Diamonds', months: 1, price: 107300, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 1584' },
  { id: 'mlbb-dia-1756', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 1756 လုံး', labelEn: 'MLBB 1756 Diamonds', months: 1, price: 118800, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 1756' },
  { id: 'mlbb-dia-2195', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 2195 လုံး', labelEn: 'MLBB 2195 Diamonds', months: 1, price: 141900, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 2195' },
  { id: 'mlbb-dia-3245', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 3245 လုံး', labelEn: 'MLBB 3245 Diamonds', months: 1, price: 214500, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 3245' },
  { id: 'mlbb-dia-3688', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 3688 လုံး', labelEn: 'MLBB 3688 Diamonds', months: 1, price: 239800, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 3688' },
  { id: 'mlbb-dia-5532', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 5532 လုံး', labelEn: 'MLBB 5532 Diamonds', months: 1, price: 291000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 5532' },
  { id: 'mlbb-dia-9288', type: 'mlbb', icon: '💎', labelMy: 'MLBB Diamond 9288 လုံး', labelEn: 'MLBB 9288 Diamonds', months: 1, price: 485000, noteMy: 'Mobile Legends · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Mobile Legends · MLBB ID + Server ID required', search: 'mlbb mobile legends diamond dia 9288' },
  { id: 'mlbb-double-50', type: 'mlbb', icon: '💎', labelMy: 'MLBB Double Diamond 50+50', labelEn: 'MLBB Double Diamonds 50+50', months: 1, price: 4000, noteMy: 'စိန် ၂ ဆ · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Double diamonds · MLBB ID + Server ID required', search: 'mlbb mobile legends double diamond dia 50+50' },
  { id: 'mlbb-double-150', type: 'mlbb', icon: '💎', labelMy: 'MLBB Double Diamond 150+150', labelEn: 'MLBB Double Diamonds 150+150', months: 1, price: 10000, noteMy: 'စိန် ၂ ဆ · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Double diamonds · MLBB ID + Server ID required', search: 'mlbb mobile legends double diamond dia 150+150' },
  { id: 'mlbb-double-250', type: 'mlbb', icon: '💎', labelMy: 'MLBB Double Diamond 250+250', labelEn: 'MLBB Double Diamonds 250+250', months: 1, price: 18350, noteMy: 'စိန် ၂ ဆ · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Double diamonds · MLBB ID + Server ID required', search: 'mlbb mobile legends double diamond dia 250+250' },
  { id: 'mlbb-double-500', type: 'mlbb', icon: '💎', labelMy: 'MLBB Double Diamond 500+500', labelEn: 'MLBB Double Diamonds 500+500', months: 1, price: 38400, noteMy: 'စိန် ၂ ဆ · MLBB ID + Server ID လိုအပ်ပါသည်', noteEn: 'Double diamonds · MLBB ID + Server ID required', search: 'mlbb mobile legends double diamond dia 500+500' },
  { id: 'pubg-uc-1800', type: 'pubg', icon: '🪖', labelMy: 'PUBG UC 1800', labelEn: 'PUBG 1800 UC', months: 1, price: 115000, noteMy: 'PUBG Mobile · Player ID လိုအပ်ပါသည်', noteEn: 'PUBG Mobile · Player ID required', search: 'pubg uc unknown cash 1800' },
  { id: 'pubg-uc-3850', type: 'pubg', icon: '🪖', labelMy: 'PUBG UC 3850', labelEn: 'PUBG 3850 UC', months: 1, price: 230000, noteMy: 'PUBG Mobile · Player ID လိုအပ်ပါသည်', noteEn: 'PUBG Mobile · Player ID required', search: 'pubg uc unknown cash 3850' },
  { id: 'pubg-uc-8100', type: 'pubg', icon: '🪖', labelMy: 'PUBG UC 8100', labelEn: 'PUBG 8100 UC', months: 1, price: 450000, noteMy: 'PUBG Mobile · Player ID လိုအပ်ပါသည်', noteEn: 'PUBG Mobile · Player ID required', search: 'pubg uc unknown cash 8100' },
  // SMM reseller (Feeling Boost, 2027-01-01): fixed packs, sell price incl.
  // ~50-100%+ markup over provider rate/1000 (cost kept server-side only).
  { id: 'smm-tg-views-10k', type: 'smm', icon: '👀', labelMy: 'Telegram Post Views 10,000', labelEn: 'Telegram Post Views 10,000', months: 1, price: 500, noteMy: 'SMM Boost · Post link လိုအပ်ပါသည်', noteEn: 'SMM Boost · post link required', search: 'smm telegram views boost', smmService: 216, smmQuantity: 10000, smmCostRate: 18 },
  { id: 'smm-tg-views-50k', type: 'smm', icon: '👀', labelMy: 'Telegram Post Views 50,000', labelEn: 'Telegram Post Views 50,000', months: 1, price: 2000, noteMy: 'SMM Boost · Post link လိုအပ်ပါသည်', noteEn: 'SMM Boost · post link required', search: 'smm telegram views boost', smmService: 216, smmQuantity: 50000, smmCostRate: 18 },
  { id: 'smm-tg-reactions-1k', type: 'smm', icon: '❤️', labelMy: 'Telegram Reactions 1,000', labelEn: 'Telegram Reactions 1,000', months: 1, price: 500, noteMy: 'SMM Boost · Post link လိုအပ်ပါသည်', noteEn: 'SMM Boost · post link required', search: 'smm telegram reactions boost', smmService: 263, smmQuantity: 1000, smmCostRate: 196 },
  { id: 'smm-tg-reactions-5k', type: 'smm', icon: '❤️', labelMy: 'Telegram Reactions 5,000', labelEn: 'Telegram Reactions 5,000', months: 1, price: 2000, noteMy: 'SMM Boost · Post link လိုအပ်ပါသည်', noteEn: 'SMM Boost · post link required', search: 'smm telegram reactions boost', smmService: 263, smmQuantity: 5000, smmCostRate: 196 },
  { id: 'smm-tg-members-1k', type: 'smm', icon: '👥', labelMy: 'Telegram Members 1,000', labelEn: 'Telegram Members 1,000', months: 1, price: 2500, noteMy: 'SMM Boost · Channel/Group link · ရက် ၃၀ refill', noteEn: 'SMM Boost · channel/group link · 30-day refill', search: 'smm telegram members subscribers boost', smmService: 556, smmQuantity: 1000, smmCostRate: 1176 },
  { id: 'smm-tg-members-5k', type: 'smm', icon: '👥', labelMy: 'Telegram Members 5,000', labelEn: 'Telegram Members 5,000', months: 1, price: 12000, noteMy: 'SMM Boost · Channel/Group link · ရက် ၃၀ refill', noteEn: 'SMM Boost · channel/group link · 30-day refill', search: 'smm telegram members subscribers boost', smmService: 556, smmQuantity: 5000, smmCostRate: 1176 },
  { id: 'smm-fb-followers-1k', type: 'smm', icon: '📘', labelMy: 'Facebook Followers 1,000', labelEn: 'Facebook Followers 1,000', months: 1, price: 3000, noteMy: 'SMM Boost · Page/Profile link လိုအပ်ပါသည်', noteEn: 'SMM Boost · page/profile link required', search: 'smm facebook followers boost', smmService: 552, smmQuantity: 1000, smmCostRate: 1323 },
  { id: 'smm-fb-followers-5k', type: 'smm', icon: '📘', labelMy: 'Facebook Followers 5,000', labelEn: 'Facebook Followers 5,000', months: 1, price: 13000, noteMy: 'SMM Boost · Page/Profile link လိုအပ်ပါသည်', noteEn: 'SMM Boost · page/profile link required', search: 'smm facebook followers boost', smmService: 552, smmQuantity: 5000, smmCostRate: 1323 },
  { id: 'smm-tt-views-10k', type: 'smm', icon: '🎵', labelMy: 'TikTok Views 10,000', labelEn: 'TikTok Views 10,000', months: 1, price: 2000, noteMy: 'SMM Boost · Video link လိုအပ်ပါသည်', noteEn: 'SMM Boost · video link required', search: 'smm tiktok views boost', smmService: 358, smmQuantity: 10000, smmCostRate: 89 },
  { id: 'smm-tt-views-50k', type: 'smm', icon: '🎵', labelMy: 'TikTok Views 50,000', labelEn: 'TikTok Views 50,000', months: 1, price: 9000, noteMy: 'SMM Boost · Video link လိုအပ်ပါသည်', noteEn: 'SMM Boost · video link required', search: 'smm tiktok views boost', smmService: 358, smmQuantity: 50000, smmCostRate: 89 },
  { id: 'smm-tt-likes-1k', type: 'smm', icon: '🎵', labelMy: 'TikTok Likes 1,000', labelEn: 'TikTok Likes 1,000', months: 1, price: 4000, noteMy: 'SMM Boost · Video link လိုအပ်ပါသည်', noteEn: 'SMM Boost · video link required', search: 'smm tiktok likes boost', smmService: 553, smmQuantity: 1000, smmCostRate: 1984 },
  { id: 'smm-tt-likes-5k', type: 'smm', icon: '🎵', labelMy: 'TikTok Likes 5,000', labelEn: 'TikTok Likes 5,000', months: 1, price: 20000, noteMy: 'SMM Boost · Video link လိုအပ်ပါသည်', noteEn: 'SMM Boost · video link required', search: 'smm tiktok likes boost', smmService: 553, smmQuantity: 5000, smmCostRate: 1984 },
];
const PAYMENTS = [
  { id: 'kbzpay', name: 'KBZPay', number: '09420236393', accountName: 'MG Htet MYET Aung' },
  { id: 'wavepay', name: 'WavePay', number: '09779944100', accountName: 'Htet Myat Aung' },
  { id: 'ayapay', name: 'AYA Pay', number: '09779944100', accountName: 'Htet MYET Aung' },
];

// ---------- storage: Postgres when DATABASE_URL set, else in-memory (dev/test) ----------
// pg warns (and pg v9 changes semantics) when the connection string carries
// sslmode=prefer/require/verify-ca. TLS is configured explicitly via the
// `ssl` option at Pool creation, so strip sslmode/uselibpqcompat from the
// string handed to pg: identical TLS behavior, no warning, and the
// DATABASE_URL environment value itself is left untouched.
function pgConnectionString(url) {
  let out = String(url);
  let prev;
  do {
    prev = out;
    out = out.replace(/([?&])(?:sslmode|uselibpqcompat)=[^&]*&?/gi, (m, p) => (p === '?' ? '?' : ''));
  } while (out !== prev);
  return out.replace(/\?&/, '?').replace(/[?&]$/, '');
}

let pool = null;
const mem = { users: new Map(), orders: [], reviews: [], settings: new Map() };
async function initDb() {
  if (!DATABASE_URL || pool) return;
  const { Pool } = require('pg');
  // Bounded waits: a Neon cold start / hang must never stall a request for
  // ~1 minute (the old defaults had no timeouts at all).
  pool = new Pool({ connectionString: pgConnectionString(DATABASE_URL), max: process.env.VERCEL ? 3 : 10,
    ssl: DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 5000, query_timeout: 15000, keepAlive: true, idleTimeoutMillis: 30000 });
  pool.on('error', e => console.warn('pg pool error', e && e.message));
  // One batched multi-statement query instead of 9 sequential round trips
  // on every cold start. Same DDL, same order, idempotent as before.
  try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS store_users(
      telegram_id TEXT PRIMARY KEY, username TEXT, first_name TEXT, created_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS store_orders(
      id TEXT PRIMARY KEY, telegram_id TEXT NOT NULL, username TEXT, plan_id TEXT NOT NULL,
      plan_label TEXT NOT NULL, price INTEGER NOT NULL, recipient TEXT NOT NULL,
      payment_method TEXT NOT NULL, screenshot TEXT, status TEXT NOT NULL DEFAULT 'PENDING',
      admin_note TEXT, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now());
    ALTER TABLE store_orders ALTER COLUMN telegram_id DROP NOT NULL;
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS phone TEXT;
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS order_code TEXT;
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'telegram';
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS provider_order_id TEXT;
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS provider_status TEXT;
    ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS provider_error TEXT;
    CREATE UNIQUE INDEX IF NOT EXISTS store_orders_code_idx ON store_orders(order_code) WHERE order_code IS NOT NULL;
    CREATE TABLE IF NOT EXISTS store_reviews(
      id TEXT PRIMARY KEY, order_id TEXT NOT NULL UNIQUE, plan_id TEXT NOT NULL, plan_label TEXT NOT NULL,
      telegram_id TEXT, display_name TEXT, rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING',
      created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS store_settings(
      key TEXT PRIMARY KEY, value TEXT, updated_at TIMESTAMPTZ DEFAULT now())`);
  } catch (e) {
    // Let the next request retry init from scratch instead of serving
    // against a half-initialised pool.
    const p = pool; pool = null; if (p) p.end().catch(() => {});
    throw e;
  }
}
const MAINT_DEFAULT = { enabled: false,
  messageMy: 'ဆိုင်ကို ခဏတာ ပြုပြင်ထိန်းသိမ်းနေပါသည်။ မကြာမီ ပြန်ဖွင့်ပါမည်။',
  messageEn: 'The store is temporarily under maintenance. We will be back soon.' };
// Env override: MAINTENANCE_MODE=on/true/1/yes forces maintenance ON
// (e.g. during host migration), whatever the DB toggle says. Unset/off
// leaves the DB/default behaviour exactly as before. Read per call so
// the effective state always reflects the current environment.
const maintenanceEnvForced = () =>
  ['on', 'true', '1', 'yes'].includes(String(process.env.MAINTENANCE_MODE || '').trim().toLowerCase());
// Effective maintenance = env forced OR stored value. Messages always
// come from the stored/default value. The stored value itself is never
// rewritten by the env, so removing the env restores DB control.
const withEnvMaintenance = (m) => ({ ...m, enabled: maintenanceEnvForced() || !!m.enabled });
// Short in-memory cache: /start, /api/config and order creation all read
// maintenance, and a DB round trip on every cold /start is exactly the
// delay being fixed. The env override is applied per call (never cached),
// and setMaintenance refreshes the cache so an admin toggle is instant
// on the instance that served it; other instances converge within 15s.
let maintCache = null; // { base, at }
async function getMaintenance() {
  if (maintCache && Date.now() - maintCache.at < 15000)
    return withEnvMaintenance(maintCache.base);
  let base = { ...MAINT_DEFAULT };
  try {
    if (pool) {
      const q = await pool.query("SELECT value FROM store_settings WHERE key='maintenance'");
      if (q.rows[0] && q.rows[0].value) base = { ...MAINT_DEFAULT, ...JSON.parse(q.rows[0].value) };
    } else if (mem.settings.has('maintenance')) base = { ...MAINT_DEFAULT, ...mem.settings.get('maintenance') };
  } catch (e) {}
  // Never cache the pre-init default: if the DB is configured but the pool
  // is not up yet, the next call must re-read the real stored value.
  if (pool || !DATABASE_URL) maintCache = { base, at: Date.now() };
  return withEnvMaintenance(base);
}
// Time-boxed maintenance read for /start and public status: if the DB is
// still waking up, answer with the default (env override still applies)
// after 1.5s instead of stalling the reply. Order creation keeps using
// the unbounded getMaintenance() so the guard stays exact where it matters.
async function maintenanceWithin(ms = 1500) {
  return Promise.race([
    getMaintenance(),
    new Promise(r => { const t = setTimeout(() => r(withEnvMaintenance({ ...MAINT_DEFAULT })), ms); if (t.unref) t.unref(); }),
  ]);
}
async function setMaintenance(m) {
  const val = { enabled: !!m.enabled,
    messageMy: String(m.messageMy || MAINT_DEFAULT.messageMy).slice(0, 300),
    messageEn: String(m.messageEn || MAINT_DEFAULT.messageEn).slice(0, 300) };
  if (pool) await pool.query(
    "INSERT INTO store_settings(key,value) VALUES('maintenance',$1) ON CONFLICT(key) DO UPDATE SET value=$1,updated_at=now()",
    [JSON.stringify(val)]);
  else mem.settings.set('maintenance', val);
  maintCache = { base: { ...MAINT_DEFAULT, ...val }, at: Date.now() };
  // Save the admin's DB choice as-is, but report the effective state:
  // while MAINTENANCE_MODE forces ON this still returns enabled:true.
  return withEnvMaintenance(val);
}
async function upsertUser(u) {
  if (pool) await pool.query(
    'INSERT INTO store_users(telegram_id,username,first_name) VALUES($1,$2,$3) ON CONFLICT(telegram_id) DO UPDATE SET username=$2,first_name=$3',
    [String(u.id), u.username || null, u.first_name || null]);
  else mem.users.set(String(u.id), u);
}
async function createOrder(o) {
  if (pool) await pool.query(
    'INSERT INTO store_orders(id,telegram_id,username,plan_id,plan_label,price,recipient,payment_method,screenshot,status,phone,order_code,source) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)',
    [o.id, o.telegramId, o.username, o.planId, o.planLabel, o.price, o.recipient, o.paymentMethod, o.screenshot, o.status, o.phone || null, o.orderCode || null, o.source || 'telegram']);
  else mem.orders.push(o);
  return o;
}
function rowToOrder(r) {
  return { id: r.id, telegramId: r.telegram_id, username: r.username, planId: r.plan_id, planLabel: r.plan_label,
    price: r.price, recipient: r.recipient, paymentMethod: r.payment_method, screenshot: r.screenshot,
    status: r.status, adminNote: r.admin_note, createdAt: r.created_at, updatedAt: r.updated_at,
    phone: r.phone || null, orderCode: r.order_code || null, source: r.source || 'telegram',
    providerOrderId: r.provider_order_id || null, providerStatus: r.provider_status || null, providerError: r.provider_error || null };
}
async function listOrders(telegramId) {
  if (pool) {
    const q = telegramId
      ? await pool.query('SELECT * FROM store_orders WHERE telegram_id=$1 ORDER BY created_at DESC LIMIT 100', [telegramId])
      : await pool.query('SELECT * FROM store_orders ORDER BY created_at DESC LIMIT 200');
    return q.rows.map(rowToOrder);
  }
  return mem.orders.filter(o => !telegramId || o.telegramId === telegramId).slice().reverse();
}
async function updateOrderStatus(id, status, note) {
  if (pool) {
    const q = await pool.query('UPDATE store_orders SET status=$2,admin_note=$3,updated_at=now() WHERE id=$1 RETURNING *', [id, status, note || null]);
    return q.rows[0] ? rowToOrder(q.rows[0]) : null;
  }
  const o = mem.orders.find(x => x.id === id);
  if (!o) return null;
  o.status = status; o.adminNote = note || null; o.updatedAt = new Date().toISOString();
  return o;
}
async function updateOrderProvider(id, providerOrderId, providerStatus, providerError) {
  if (pool) {
    const q = await pool.query('UPDATE store_orders SET provider_order_id=$2,provider_status=$3,provider_error=$4,updated_at=now() WHERE id=$1 RETURNING *',
      [id, providerOrderId || null, providerStatus || null, providerError || null]);
    return q.rows[0] ? rowToOrder(q.rows[0]) : null;
  }
  const o = mem.orders.find(x => x.id === id);
  if (!o) return null;
  o.providerOrderId = providerOrderId || null; o.providerStatus = providerStatus || null; o.providerError = providerError || null;
  o.updatedAt = new Date().toISOString();
  return o;
}
async function getOrderByCode(code) {
  if (pool) { const q = await pool.query('SELECT * FROM store_orders WHERE order_code=$1', [code]); return q.rows[0] ? rowToOrder(q.rows[0]) : null; }
  return mem.orders.find(x => x.orderCode === code) || null;
}
async function getOrder(id) {
  if (pool) { const q = await pool.query('SELECT * FROM store_orders WHERE id=$1', [id]); return q.rows[0] ? rowToOrder(q.rows[0]) : null; }
  return mem.orders.find(x => x.id === id) || null;
}

function rowToReview(r) {
  return { id: r.id, orderId: r.order_id, planId: r.plan_id, planLabel: r.plan_label,
    telegramId: r.telegram_id, displayName: r.display_name, rating: r.rating, text: r.text,
    status: r.status, createdAt: r.created_at, updatedAt: r.updated_at };
}
async function createReview(r) {
  if (pool) await pool.query(
    'INSERT INTO store_reviews(id,order_id,plan_id,plan_label,telegram_id,display_name,rating,text,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [r.id, r.orderId, r.planId, r.planLabel, r.telegramId, r.displayName, r.rating, r.text, r.status]);
  else mem.reviews.push(r);
  return r;
}
async function listReviews(status, planId) {
  if (pool) {
    const cond = [], args = [];
    if (status) { args.push(status); cond.push(`status=$${args.length}`); }
    if (planId) { args.push(planId); cond.push(`plan_id=$${args.length}`); }
    const q = await pool.query(`SELECT * FROM store_reviews ${cond.length ? 'WHERE ' + cond.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 200`, args);
    return q.rows.map(rowToReview);
  }
  return mem.reviews.filter(r => (!status || r.status === status) && (!planId || r.planId === planId)).slice().reverse();
}
async function getReviewByOrder(orderId) {
  if (pool) { const q = await pool.query('SELECT * FROM store_reviews WHERE order_id=$1', [orderId]); return q.rows[0] ? rowToReview(q.rows[0]) : null; }
  return mem.reviews.find(r => r.orderId === orderId) || null;
}
async function getReview(id) {
  if (pool) { const q = await pool.query('SELECT * FROM store_reviews WHERE id=$1', [id]); return q.rows[0] ? rowToReview(q.rows[0]) : null; }
  return mem.reviews.find(r => r.id === id) || null;
}
async function updateReviewStatus(id, status) {
  if (pool) {
    const q = await pool.query('UPDATE store_reviews SET status=$2,updated_at=now() WHERE id=$1 RETURNING *', [id, status]);
    return q.rows[0] ? rowToReview(q.rows[0]) : null;
  }
  const r = mem.reviews.find(x => x.id === id);
  if (!r) return null;
  r.status = status; r.updatedAt = new Date().toISOString();
  return r;
}

// ---------- auth ----------
function signSession(user) {
  const payload = Buffer.from(JSON.stringify({ id: String(user.id), username: user.username || null,
    first_name: user.first_name || null, photo_url: user.photo_url || null, exp: Date.now() + 7 * 864e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}
function verifySession(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expect = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try { const u = JSON.parse(Buffer.from(payload, 'base64url').toString()); return u.exp > Date.now() ? u : null; }
  catch { return null; }
}
function validateInitData(initData) {
  if (!BOT_TOKEN || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash'); if (!hash) return null;
  params.delete('hash');
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(check).digest('hex');
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;
  try { return JSON.parse(params.get('user') || 'null'); } catch { return null; }
}
const isAdmin = u => !!u && ADMIN_IDS.has(String(u.id));
// Telegram Login Widget verification: secret = SHA256(bot_token),
// hash = HMAC_SHA256(data_check_string, secret) hex. See core.telegram.org/widgets/login
function validateTelegramWidget(data, botToken = BOT_TOKEN) {
  if (!botToken || !data || typeof data !== 'object' || !data.hash || !data.id) return null;
  const fields = {};
  for (const k of ['id','first_name','last_name','username','photo_url','auth_date']) {
    if (data[k] !== undefined && data[k] !== null && data[k] !== '') fields[k] = String(data[k]);
  }
  const check = Object.keys(fields).sort().map(k => `${k}=${fields[k]}`).join('\n');
  const secret = crypto.createHash('sha256').update(botToken).digest();
  const calc = crypto.createHmac('sha256', secret).update(check).digest('hex');
  const hash = String(data.hash);
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(data.auth_date || 0);
  if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) return null;
  return { id: String(data.id), username: data.username || null, first_name: data.first_name || null,
    last_name: data.last_name || null, photo_url: data.photo_url || null };
}

// ---------- helpers ----------
function send(res, code, body, type, extraHeaders) {
  const data = type ? body : JSON.stringify(body);
  // frame-ancestors (not X-Frame-Options) so the Mini App still loads
  // inside Telegram clients; mirrored in vercel.json for static files.
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
    ...(extraHeaders || {}) });
  res.end(data);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 6 * 1024 * 1024) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}
const rate = new Map();
function rateLimited(key, limit) {
  const now = Date.now(); const arr = (rate.get(key) || []).filter(t => now - t < 60000);
  arr.push(now); rate.set(key, arr); return arr.length > limit;
}
function validScreenshot(s) {
  if (typeof s !== 'string') return false;
  const m = s.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || s.length > 4 * 1024 * 1024) return false;
  const buf = Buffer.from(m[2], 'base64');
  if (m[1] === 'jpeg') return buf[0] === 0xff && buf[1] === 0xd8;
  if (m[1] === 'png') return buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
}
async function telegramApi(method, payload) {
  if (!BOT_TOKEN) return null;
  try {
    // Hard 10s cap per call: previously a hung Telegram fetch could stall
    // /start replies and cold-start setup indefinitely.
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout
      ? AbortSignal.timeout(10000) : undefined;
    const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal });
    return await r.json();
  } catch { return null; }
}
// Freemodel workflow webhook (owner order 2026-12-29): fired server-side,
// fire-and-forget, after an order is successfully created. Key comes from
// FREEMODEL_KEY env (owner entered it in Vercel 2026-12-29 under that name;
// FREEMODEL_WORKFLOW_KEY kept as fallback). Unset/invalid = skip silently.
// Never blocks/fails the order; logs carry no PII and no secret.
const FREEMODEL_WORKFLOW_URL = 'https://hooks.freemodel.in/v1/workflows/w0my7qmpu3pvkysgw1/run';
async function notifyFreemodelWorkflow(order, buyer = {}, deps = {}) {
  const key = String(deps.key !== undefined ? deps.key
    : (process.env.FREEMODEL_KEY || process.env.FREEMODEL_WORKFLOW_KEY || '')).trim();
  if (!key || /\s/.test(key)) return { skipped: true };
  const name = String(buyer.first_name || buyer.username || order.username || order.recipient || '').trim();
  const payload = { name };
  const phone = String(order.phone || '').trim();
  if (phone) payload.phone = phone;
  const fetchImpl = deps.fetch || fetch;
  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout
      ? AbortSignal.timeout(deps.timeoutMs || 5000) : undefined;
    const r = await fetchImpl(FREEMODEL_WORKFLOW_URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal });
    if (!r.ok) console.warn('freemodel workflow webhook failed: HTTP ' + r.status);
    return { ok: !!r.ok, status: r.status };
  } catch (e) {
    console.warn('freemodel workflow webhook error: ' + (e && e.name ? e.name : 'unknown'));
    return { ok: false };
  }
}
async function notifyAdmins(text, replyMarkup) {
  for (const id of ADMIN_IDS) {
    const payload = { chat_id: id, text };
    if (replyMarkup) payload.reply_markup = replyMarkup;
    await telegramApi('sendMessage', payload);
  }
}
const yangonTime = d => new Date(d || Date.now()).toLocaleString('en-GB',
  { timeZone: 'Asia/Yangon', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true }) + ' (Yangon)';
const recipientLine = (planType, recipient) => planType === 'mlbb' || planType === 'pubg' ? '🎮 ' + recipient : planType === 'smm' ? '🔗 ' + recipient : '@' + recipient;
// Bot profile text: current catalog, no prices/stats (prices change).
const BOT_DESCRIPTION = '⭐ H-Premium Store — Telegram Premium (MMK ၃ လ / ၆ လ / ၁ နှစ်, Gift Plan), Telegram Stars, MLBB Diamonds, PUBG UC နှင့် AI & Apps များကို စိတ်ချစွာ ဝယ်ယူပါ။ ဈေးနှုန်းများ အတက်အကျ ရှိနိုင်ပါသည်။ ဆက်သွယ်ရန် @player00h';
const BOT_SHORT_DESCRIPTION = '⭐ Telegram Premium · Stars · MLBB · PUBG UC';
// Premium (custom) emoji icons — Golden Icon pack (gold metallic), NOT Pulsar.
// Bot owner has Telegram Premium. IDs verified: telegram-bot-ui.hlixli.com/emoji/Golden_Icons
const ICON = {
  crown: '5242734542342595995', cart: '5242609103527746759',
  fire: '5242722640988219255', sparkle: '5242390476807479264',
  check: '5244698746851173535', percent: '5242619660557363271',
  bolt: '5242686855320708155', arrow: '5240125469969361060',
};
const tgEmoji = (id, fallback) => `<tg-emoji emoji-id="${id}">${fallback}</tg-emoji>`;
// Pure reply builder for bot webhook updates (testable without Telegram).
function botReplyFor(update, maintenance, isAdminUser) {
  const msg = update && update.message;
  if (!msg || typeof msg.text !== 'string' || !msg.chat) return null;
  const text = msg.text.trim();
  if (maintenance && maintenance.enabled && !isAdminUser) {
    return { chat_id: msg.chat.id, text: '🛠️ ' + (maintenance.messageMy || MAINT_DEFAULT.messageMy) + '\n' + (maintenance.messageEn || MAINT_DEFAULT.messageEn) + '\n💬 @player00h' };
  }
  if (/^\/start(@\w+)?(\s|$)/.test(text)) {
    return { chat_id: msg.chat.id, parse_mode: 'HTML',
      text: tgEmoji(ICON.crown, '👑') + ' <b>H-Premium Store</b> မှ ကြိုဆိုပါတယ်!\n' + tgEmoji(ICON.sparkle, '✨') + ' Telegram Premium, Stars, ' + tgEmoji(ICON.fire, '🔥') + ' MLBB Diamonds နှင့် အခြား digital service များကို စိတ်ချစွာ ဝယ်ယူနိုင်ပါတယ်။\n\nWelcome to H-Premium Store! Buy Telegram Premium, Stars, MLBB Diamonds and more safely.' };
  }
  if (text.startsWith('/')) return null; // unknown command: stay silent
  return { chat_id: msg.chat.id,
    text: '⭐ H-Premium Store\nဝယ်ယူရန် အောက်က Store button ကို နှိပ်ပါ။ အကူအညီလိုရင် @player00h ကို ဆက်သွယ်ပါ။\nTap the Store button below to shop, or contact @player00h for help.' };
}
async function sendBotReply(payload) {
  let r = await telegramApi('sendMessage', payload);
  if (!r || r.ok === false) r = await telegramApi('sendMessage', payload); // one retry
  return r;
}
function storeButton(label, style, icon) {
  if (!WEBAPP_URL) return undefined;
  const btn = { text: label, icon_custom_emoji_id: icon || ICON.cart, web_app: { url: WEBAPP_URL } };
  if (style) btn.style = style;
  return { inline_keyboard: [[btn]] };
}
function adminOrderNotification(order, plan, payment, buyerLine) {
  return [
    `🛒 New H-Premium order — ${order.orderCode || order.id}`,
    `📦 ${plan.labelEn}`,
    `💰 ${plan.price.toLocaleString()} MMK · ${payment.name}`,
    `👤 Recipient: ${recipientLine(plan.type, order.recipient)}`,
    buyerLine,
    `🌐 Source: ${order.source === 'web' ? 'Web (guest)' : 'Telegram Mini App'}`,
    `🕐 ${yangonTime(order.createdAt)}`,
    '📸 Payment screenshot attached in Admin inbox — please verify amount & account name, then Approve.',
  ].filter(Boolean).join('\n');
}
const STATUS_MY = {
  PENDING: '⏳ အော်ဒါ လက်ခံရရှိပါပြီ — ငွေလွှဲ စစ်ဆေးနေပါသည်',
  APPROVED: '✅ ငွေလွှဲ အတည်ပြုပြီးပါပြီ — ပို့ပေးရန် ပြင်ဆင်နေပါသည်',
  DELIVERED: '🎉 ပို့ပေးပြီးပါပြီ — ကျေးဇူးတင်ပါသည်!',
  REJECTED: '❌ အော်ဒါကို အတည်မပြုနိုင်ပါ — အသေးစိတ်အတွက် ဆက်သွယ်ပါ',
};
function buyerOrderNotification(order, status, note) {
  const lines = [
    '⭐ H-Premium Store',
    STATUS_MY[status] || status,
    `🧾 Order: ${order.orderCode || order.id}`,
    `📦 ${order.planLabel}`,
    `💰 ${Number(order.price).toLocaleString()} MMK`,
  ];
  if (status === 'DELIVERED') lines.push('⭐ အဆင်ပြေရင် App ထဲမှာ Review လေး ရေးပေးပါဦး');
  if (status === 'REJECTED') lines.push('💬 @player00h ကို ဆက်သွယ်မေးမြန်းနိုင်ပါသည်');
  if (note) lines.push('📝 ' + note);
  return lines.join('\n');
}
const normalizePhone = v => String(v || '').replace(/[\s-]/g, '').replace(/^\+95/, '0');
const validPhone = v => /^09\d{7,11}$/.test(normalizePhone(v));
const makeOrderCode = () => 'HP-' + crypto.randomBytes(4).toString('hex').toUpperCase();
function parseOrderInput(b) {
  const plan = PLANS.find(x => x.id === b.planId);
  const payment = PAYMENTS.find(x => x.id === b.paymentMethod);
  if (!plan) return { error: 'invalid plan' };
  if (plan.type === 'vpn') return { error: 'VPN ကို အရမ်းတန် Data စတိုး @AyanTanStoreBot တွင် ဝယ်ယူပါ (https://t.me/AyanTanStoreBot)' };
  if (!payment) return { error: 'invalid payment method' };
  let recipient;
  if (plan.type === 'mlbb') {
    const m = String(b.recipient || '').trim().match(/^(\d{5,15})(?:\s*\(\s*(\d{3,6})\s*\)|\s+(\d{3,6}))$/);
    if (!m) return { error: 'invalid MLBB ID + Server ID (e.g. 12345678 (1234))' };
    recipient = `${m[1]} (${m[2] || m[3]})`;
  } else if (plan.type === 'pubg') {
    recipient = String(b.recipient || '').trim();
    if (!/^\d{5,15}$/.test(recipient)) return { error: 'invalid PUBG Player ID (digits only)' };
  } else if (plan.type === 'smm') {
    recipient = String(b.recipient || '').trim();
    if (!/^(https:\/\/[^\s]{4,290}|@?[A-Za-z0-9_.]{3,64})$/.test(recipient))
      return { error: 'invalid link / username (e.g. https://t.me/channel/123)' };
  } else {
    recipient = String(b.recipient || '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9_]{3,64}$/.test(recipient)) return { error: 'invalid recipient username' };
  }
  if (!validScreenshot(b.screenshot)) return { error: 'invalid screenshot (jpeg/png/webp, max ~3MB)' };
  return { plan, payment, recipient };
}
const publicOrder = (o, withScreenshot) => ({ id: o.id, planId: o.planId, planLabel: o.planLabel, price: o.price,
  recipient: o.recipient, paymentMethod: o.paymentMethod, status: o.status, adminNote: o.adminNote || null,
  username: o.username || null, telegramId: o.telegramId, createdAt: o.createdAt,
  orderCode: o.orderCode || null, source: o.source || 'telegram',
  phone: withScreenshot ? (o.phone || null) : undefined,
  providerOrderId: withScreenshot ? (o.providerOrderId || null) : undefined,
  providerStatus: withScreenshot ? (o.providerStatus || null) : undefined,
  providerError: withScreenshot ? (o.providerError || null) : undefined,
  screenshot: withScreenshot ? o.screenshot : undefined });

const publicReview = r => ({ id: r.id, orderId: r.orderId, planId: r.planId, planLabel: r.planLabel,
  displayName: r.displayName || 'Customer', rating: r.rating, text: r.text, status: r.status, createdAt: r.createdAt });
const reviewSummary = reviews => ({ count: reviews.length,
  average: reviews.length ? Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length * 10) / 10 : null });
async function withReview(order, withScreenshot) {
  const out = publicOrder(order, withScreenshot);
  const review = await getReviewByOrder(order.id);
  out.review = review ? publicReview(review) : null;
  return out;
}
function parseReviewInput(b) {
  const rating = Number(b.rating);
  const text = String(b.text || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'rating must be 1-5' };
  if (text.length < 2 || text.length > 500) return { error: 'review text must be 2-500 characters' };
  return { rating, text };
}
async function submitReview(order, b, displayName, telegramId) {
  if (order.status !== 'DELIVERED') return { code: 403, error: 'only delivered orders can be reviewed' };
  const parsed = parseReviewInput(b);
  if (parsed.error) return { code: 400, error: parsed.error };
  if (await getReviewByOrder(order.id)) return { code: 409, error: 'review already submitted for this order' };
  try {
    const review = await createReview({ id: 'rev_' + crypto.randomBytes(6).toString('hex'), orderId: order.id,
      planId: order.planId, planLabel: order.planLabel, telegramId: telegramId || null,
      displayName: displayName || 'Customer', rating: parsed.rating, text: parsed.text, status: 'PENDING',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    await notifyAdmins(`⭐ New H-Premium review pending approval\n${'★'.repeat(parsed.rating)} ${parsed.rating}/5 · ${order.planLabel}\n${parsed.text}`).catch(() => {});
    return { code: 201, review: publicReview(review) };
  } catch (e) {
    if (e && e.code === '23505') return { code: 409, error: 'review already submitted for this order' };
    throw e;
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/manifest+json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8' };

// ---------- SMM reseller (Feeling Boost) ----------
// Key ONLY from FEELING_BOOST_API_KEY env (owner adds it in Vercel himself;
// never in chat/code). Missing key = SMM ordering disabled in UI + API.
const smmEnabled = () => !!String(process.env.FEELING_BOOST_API_KEY || '').trim();
const SMM_NOTICE_MY = 'SMM Boost အော်ဒါကို ခဏ ပိတ်ထားပါသည် — မကြာမီ ပြန်ဖွင့်ပါမည်။ အသေးစိတ် @player00h';
const SMM_NOTICE_EN = 'SMM Boost ordering is temporarily closed — opening soon. Contact @player00h';
const publicPlan = p => { const { smmService, smmCostRate, ...rest } = p; return rest; };
// Place provider order server-side AFTER owner approves payment.
// request_id = our order id (idempotency per provider docs). Never throws.
async function placeSmmOrder(order, deps = {}) {
  const plan = PLANS.find(x => x.id === order.planId);
  if (!plan || plan.type !== 'smm') return { skipped: true };
  if (order.providerOrderId) return { ok: true, providerOrderId: order.providerOrderId, already: true };
  const key = String(deps.key !== undefined ? deps.key : (process.env.FEELING_BOOST_API_KEY || '')).trim();
  if (!key) return { ok: false, error: 'FEELING_BOOST_API_KEY not set in Vercel env' };
  const fetchImpl = deps.fetch || fetch;
  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined;
    const body = new URLSearchParams({ key, action: 'add', service: String(plan.smmService),
      link: order.recipient, quantity: String(plan.smmQuantity), request_id: order.id });
    const r = await fetchImpl('https://feelingstore.asia/api/v2', { method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (compatible; H-Premium-Store/2.0)' },
      body: body.toString(), signal, redirect: 'manual' });
    const data = await r.json().catch(() => ({}));
    if (r.ok && data && (data.order !== undefined && data.order !== null && data.order !== ''))
      return { ok: true, providerOrderId: String(data.order) };
    const msg = (data && (data.error || data.message)) || ('HTTP ' + r.status);
    return { ok: false, error: String(msg).slice(0, 300) };
  } catch (e) {
    return { ok: false, error: 'provider request failed: ' + (e && e.name ? e.name : 'unknown') };
  }
}
async function runSmmPlacement(order) {
  const result = await placeSmmOrder(order);
  if (result.skipped) return order;
  const updated = await updateOrderProvider(order.id,
    result.ok ? result.providerOrderId : (order.providerOrderId || null),
    result.ok ? 'PLACED' : 'FAILED', result.ok ? null : result.error);
  if (!result.ok)
    await notifyAdmins(`⚠️ SMM provider order FAILED — ${order.orderCode || order.id}\n📦 ${order.planLabel}\n🔗 ${order.recipient}\n❌ ${result.error}\nAdmin inbox မှာ Retry နှိပ်နိုင်ပါသည် (balance/key စစ်ပါ)`).catch(() => {});
  return updated || order;
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/health') return send(res, 200, { ok: true, service: 'h-premium-store', db: !!pool, telegramConfigured: !!BOT_TOKEN });
    if (p === '/api/config') return send(res, 200, { storeName: 'H-Premium Store', owner: '@player00h', plans: PLANS.map(publicPlan), payments: PAYMENTS, smm: { enabled: smmEnabled(), noticeMy: SMM_NOTICE_MY, noticeEn: SMM_NOTICE_EN },
      noteMy: 'ဈေးနှုန်းများ အတက်အကျ ရှိနိုင်ပါသည်', noteEn: 'Prices may change', devAuth: ALLOW_DEV_AUTH, webGuest: false, loginRequired: true, alwaysOpen: true, storeStatus: 'ALWAYS_OPEN', telegramLoginBot: 'h_premiumstorebot', telegramLoginDomain: TELEGRAM_LOGIN_DOMAIN, maintenance: await maintenanceWithin() });
    if (p === '/api/maintenance/status' && req.method === 'GET')
      return send(res, 200, { maintenance: await maintenanceWithin() });
    if (p === '/api/auth/telegram' && req.method === 'POST') {
      const { initData } = await readBody(req);
      const user = validateInitData(initData);
      if (!user) return send(res, 401, { error: 'invalid telegram auth' });
      await upsertUser(user);
      return send(res, 200, { token: signSession(user), user: { id: String(user.id), username: user.username || null, firstName: user.first_name || null, isAdmin: isAdmin(user) } });
    }
    if (p === '/api/auth/telegram-widget' && req.method === 'POST') {
      const b = await readBody(req);
      const user = validateTelegramWidget(b && b.user ? b.user : b);
      if (!user) return send(res, 401, { error: 'invalid telegram login' });
      await upsertUser(user);
      return send(res, 200, { token: signSession(user), user: { id: user.id, username: user.username, firstName: user.first_name, photoUrl: user.photo_url, isAdmin: isAdmin(user) } });
    }
    if (p === '/api/auth/dev' && req.method === 'POST') {
      if (!ALLOW_DEV_AUTH) return send(res, 403, { error: 'dev auth disabled' });
      const b = await readBody(req);
      const user = { id: String(b.id || '1001'), username: b.username || 'devuser', first_name: b.firstName || 'Dev' };
      await upsertUser(user);
      return send(res, 200, { token: signSession(user), user: { id: user.id, username: user.username, firstName: user.first_name, isAdmin: isAdmin(user) } });
    }
    if (p === '/telegram/webhook' && req.method === 'POST') {
      // QA-36 fail-closed: missing TELEGRAM_WEBHOOK_SECRET must never open the webhook.
      if (!WEBHOOK_SECRET || req.headers['x-telegram-bot-api-secret-token'] !== WEBHOOK_SECRET) return send(res, 401, { error: 'bad secret' });
      const update = await readBody(req);
      const fromId = update.message && update.message.from && update.message.from.id;
      const payload = botReplyFor(update, await maintenanceWithin(), ADMIN_IDS.has(String(fromId)));
      if (payload) {
        if (WEBAPP_URL) payload.reply_markup = storeButton('Open Store', 'primary', ICON.cart);
        await sendBotReply(payload);
      }
      return send(res, 200, { ok: true });
    }
    if (p === '/api/web/orders' && req.method === 'POST') {
      return send(res, 401, { error: 'login required' });
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'web';
      if (rateLimited('weborder:' + ip, 10)) return send(res, 429, { error: 'too many orders' });
      const b = await readBody(req);
      const parsed = parseOrderInput(b);
      if (parsed.error) return send(res, 400, { error: parsed.error });
      if (!validPhone(b.phone)) return send(res, 400, { error: 'invalid phone number' });
      const phone = normalizePhone(b.phone);
      const order = await createOrder({ id: 'ord_' + crypto.randomBytes(6).toString('hex'), telegramId: null,
        username: parsed.recipient, planId: parsed.plan.id, planLabel: parsed.plan.labelEn, price: parsed.plan.price,
        recipient: parsed.recipient, paymentMethod: parsed.payment.id, screenshot: b.screenshot, status: 'PENDING',
        phone, orderCode: makeOrderCode(), source: 'web',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      notifyAdmins(adminOrderNotification(order, parsed.plan, parsed.payment, `📞 Phone: ${phone}`), storeButton('Open Admin Inbox', undefined, ICON.check)).catch(() => {});
      notifyFreemodelWorkflow(order, { username: parsed.recipient }).catch(() => {});
      return send(res, 201, { order: publicOrder(order) });
    }
    if (p === '/api/web/orders/lookup' && req.method === 'POST') {
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'web';
      if (rateLimited('lookup:' + ip, 20)) return send(res, 429, { error: 'too many lookups' });
      const b = await readBody(req);
      const code = String(b.code || '').trim().toUpperCase();
      const order = code ? await getOrderByCode(code) : null;
      if (!order || !order.phone || normalizePhone(b.phone) !== normalizePhone(order.phone))
        return send(res, 404, { error: 'order not found' });
      return send(res, 200, { order: await withReview(order) });
    }
    if (p === '/api/reviews' && req.method === 'GET') {
      const planId = url.searchParams.get('planId') || null;
      if (planId && !PLANS.some(x => x.id === planId)) return send(res, 400, { error: 'invalid plan' });
      const reviews = await listReviews('APPROVED', planId);
      // Public, approved-only data: let the CDN absorb repeat reads.
      return send(res, 200, { reviews: reviews.slice(0, 50).map(publicReview), summary: reviewSummary(reviews) },
        undefined, { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' });
    }
    if (p === '/api/web/reviews' && req.method === 'POST') {
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'web';
      if (rateLimited('webreview:' + ip, 10)) return send(res, 429, { error: 'too many reviews' });
      const b = await readBody(req);
      const code = String(b.code || '').trim().toUpperCase();
      const order = code ? await getOrderByCode(code) : null;
      if (!order || !order.phone || normalizePhone(b.phone) !== normalizePhone(order.phone))
        return send(res, 404, { error: 'order not found' });
      const result = await submitReview(order, b, /^\d+ \(\d+\)$/.test(order.recipient) ? 'MLBB Player' : '@' + order.recipient, null);
      return send(res, result.code, result.error ? { error: result.error } : { review: result.review });
    }
    // authenticated routes
    const authUser = verifySession((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (p.startsWith('/api/orders') || p.startsWith('/api/admin') || p === '/api/me' || p === '/api/reviews/mine' || (p === '/api/reviews' && req.method === 'POST')) {
      if (!authUser) return send(res, 401, { error: 'unauthorized' });
    }
    if (p === '/api/me') return send(res, 200, { id: authUser.id, username: authUser.username, firstName: authUser.first_name, photoUrl: authUser.photo_url || null, isAdmin: isAdmin(authUser) });
    if (p === '/api/orders' && req.method === 'POST') {
      const maint = await getMaintenance();
      if (maint.enabled && !isAdmin(authUser)) return send(res, 503, { error: 'maintenance', maintenance: maint });
      if (rateLimited('order:' + authUser.id, 10)) return send(res, 429, { error: 'too many orders' });
      const b = await readBody(req);
      const parsed = parseOrderInput(b);
      if (parsed.error) return send(res, 400, { error: parsed.error });
      const { plan, payment, recipient } = parsed;
      if (plan.type === 'smm' && !smmEnabled())
        return send(res, 503, { error: SMM_NOTICE_MY, smmDisabled: true });
      const order = await createOrder({ id: 'ord_' + crypto.randomBytes(6).toString('hex'), telegramId: String(authUser.id),
        username: authUser.username || null, planId: plan.id, planLabel: plan.labelEn, price: plan.price,
        recipient, paymentMethod: payment.id, screenshot: b.screenshot, status: 'PENDING',
        phone: validPhone(b.phone) ? normalizePhone(b.phone) : null, orderCode: makeOrderCode(), source: 'telegram',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      notifyFreemodelWorkflow(order, authUser).catch(() => {});
      await Promise.allSettled([
        notifyAdmins(adminOrderNotification(order, plan, payment, `🙋 Buyer: ${authUser.username ? '@' + authUser.username : 'ID ' + authUser.id}`), storeButton('Open Admin Inbox', undefined, ICON.check)),
        telegramApi('sendMessage', { chat_id: authUser.id, text: buyerOrderNotification(order, 'PENDING'),
          ...(storeButton('View My Orders', undefined, ICON.percent) ? { reply_markup: storeButton('View My Orders', undefined, ICON.percent) } : {}) }),
      ]);
      return send(res, 201, { order: publicOrder(order) });
    }
    if (p === '/api/orders' && req.method === 'GET') {
      const orders = await listOrders(String(authUser.id));
      return send(res, 200, { orders: await Promise.all(orders.map(o => withReview(o))) });
    }
    if (p === '/api/reviews' && req.method === 'POST') {
      if (rateLimited('review:' + authUser.id, 10)) return send(res, 429, { error: 'too many reviews' });
      const b = await readBody(req);
      const order = b.orderId ? await getOrder(String(b.orderId)) : null;
      if (!order || String(order.telegramId) !== String(authUser.id)) return send(res, 404, { error: 'order not found' });
      const result = await submitReview(order, b, authUser.username ? '@' + authUser.username : (authUser.first_name || 'Customer'), String(authUser.id));
      return send(res, result.code, result.error ? { error: result.error } : { review: result.review });
    }
    if (p === '/api/reviews/mine' && req.method === 'GET') {
      const orders = await listOrders(String(authUser.id));
      const found = await Promise.all(orders.map(o => getReviewByOrder(o.id)));
      return send(res, 200, { reviews: found.filter(Boolean).map(publicReview) });
    }
    if (p.startsWith('/api/admin')) {
      if (!isAdmin(authUser)) return send(res, 403, { error: 'admin only' });
      if (p === '/api/admin/maintenance' && req.method === 'GET')
        return send(res, 200, { maintenance: await getMaintenance() });
      if (p === '/api/admin/maintenance' && req.method === 'POST') {
        const b = await readBody(req);
        return send(res, 200, { maintenance: await setMaintenance(b || {}) });
      }
      if (p === '/api/admin/orders' && req.method === 'GET') {
        const orders = await listOrders(null);
        return send(res, 200, { orders: await Promise.all(orders.map(o => withReview(o, true))),
          stats: { total: orders.length, pending: orders.filter(o => o.status === 'PENDING').length,
            approved: orders.filter(o => o.status === 'APPROVED').length, delivered: orders.filter(o => o.status === 'DELIVERED').length,
            revenueDelivered: orders.filter(o => o.status === 'DELIVERED').reduce((s, o) => s + o.price, 0) } });
      }
      if (p === '/api/admin/reviews' && req.method === 'GET') {
        const reviews = await listReviews(null, null);
        return send(res, 200, { reviews: reviews.map(publicReview),
          stats: { total: reviews.length, pending: reviews.filter(r => r.status === 'PENDING').length,
            approved: reviews.filter(r => r.status === 'APPROVED').length, rejected: reviews.filter(r => r.status === 'REJECTED').length } });
      }
      const rm = p.match(/^\/api\/admin\/reviews\/([\w-]+)\/status$/);
      if (rm && req.method === 'POST') {
        const b = await readBody(req);
        if (!['APPROVED', 'REJECTED'].includes(b.status)) return send(res, 400, { error: 'invalid review status' });
        const review = await getReview(rm[1]);
        if (!review) return send(res, 404, { error: 'review not found' });
        const updated = await updateReviewStatus(review.id, b.status);
        return send(res, 200, { review: publicReview(updated) });
      }
      const sm = p.match(/^\/api\/admin\/orders\/([\w-]+)\/smm-retry$/);
      if (sm && req.method === 'POST') {
        const order = await getOrder(sm[1]);
        if (!order) return send(res, 404, { error: 'order not found' });
        const plan = PLANS.find(x => x.id === order.planId);
        if (!plan || plan.type !== 'smm') return send(res, 400, { error: 'not an SMM order' });
        if (order.status !== 'APPROVED') return send(res, 400, { error: 'approve payment first' });
        const updated = await runSmmPlacement(order);
        return send(res, 200, { order: publicOrder(updated, true) });
      }
      const m = p.match(/^\/api\/admin\/orders\/([\w-]+)\/status$/);
      if (m && req.method === 'POST') {
        const b = await readBody(req);
        const order = await getOrder(m[1]);
        if (!order) return send(res, 404, { error: 'order not found' });
        const allowed = { PENDING: ['APPROVED', 'REJECTED'], APPROVED: ['DELIVERED', 'REJECTED'], REJECTED: [], DELIVERED: [] };
        if (!allowed[order.status].includes(b.status)) return send(res, 400, { error: `cannot move ${order.status} -> ${b.status}` });
        let updated = await updateOrderStatus(order.id, b.status, String(b.note || '').slice(0, 500));
        // Owner approved payment -> place SMM provider order server-side.
        if (b.status === 'APPROVED') updated = await runSmmPlacement(updated);
        if (order.telegramId) await telegramApi('sendMessage', { chat_id: order.telegramId,
          text: buyerOrderNotification(updated, b.status, String(b.note || '').trim()),
          ...(storeButton('View My Orders', undefined, ICON.percent) ? { reply_markup: storeButton('View My Orders', undefined, ICON.percent) } : {}) }).catch(() => {});
        return send(res, 200, { order: publicOrder(updated, true) });
      }
    }
    if (p.startsWith('/api/')) return send(res, 404, { error: 'not found' });
    // static
    const file = p === '/' ? 'index.html' : p.slice(1);
    const full = path.join(__dirname, 'public', path.normalize(file));
    if (full !== path.join(__dirname, 'public') && !full.startsWith(path.join(__dirname, 'public') + path.sep)) return send(res, 404, 'not found', 'text/plain');
    res.setHeader('Cache-Control', 'no-cache');
    if (fs.existsSync(full) && !fs.statSync(full).isDirectory())
      return send(res, 200, fs.readFileSync(full), MIME[path.extname(full)] || 'application/octet-stream');
    // PWA icons are stored base64 (.png.b64) in git; decode on the fly
    if (full.endsWith('.png') && fs.existsSync(full + '.b64'))
      return send(res, 200, Buffer.from(fs.readFileSync(full + '.b64', 'utf8').trim(), 'base64'), 'image/png');
    return send(res, 404, 'not found', 'text/plain');
  } catch (e) {
    if (e.message === 'too large') return send(res, 413, { error: 'payload too large' });
    console.error('error', e.message);
    return send(res, 500, { error: 'server error' });
  }
}

// Telegram webhook/menu/description setup. Called once at startup on Render
// (via start) and once per cold start on Vercel (via api/index.js).
async function setupTelegram() {
  if (BOT_TOKEN && WEBAPP_URL) {
    const wh = { url: WEBAPP_URL.replace(/\/$/, '') + '/telegram/webhook' };
    if (WEBHOOK_SECRET) wh.secret_token = WEBHOOK_SECRET;
    let whOk = false;
    for (let attempt = 1; attempt <= 3 && !whOk; attempt++) {
      const r = await telegramApi('setWebhook', wh);
      whOk = !!(r && r.ok);
      if (!whOk) console.warn(`setWebhook failed (attempt ${attempt}/3)`);
    }
    // Independent registrations in parallel, not 4 sequential round trips.
    await Promise.allSettled([
      telegramApi('setChatMenuButton', { menu_button: { type: 'web_app', text: '🛒 Store', web_app: { url: WEBAPP_URL } } }),
      telegramApi('setMyCommands', [{ command: 'start', description: 'Open H-Premium Store' }]),
      telegramApi('setMyDescription', { description: BOT_DESCRIPTION }),
      telegramApi('setMyShortDescription', { short_description: BOT_SHORT_DESCRIPTION }),
    ]);
    console.log('bot webhook + menu configured, webhookOk=' + whOk);
  }
}

async function start() {
  await initDb();
  const server = http.createServer(handler);
  await new Promise(r => server.listen(PORT, r));
  console.log(`H-Premium Store listening on ${PORT} db=${!!pool}`);
  // Bot registration is background work; never block serving on it.
  setupTelegram().catch(e => console.warn('setupTelegram failed', e && e.message));
  return server;
}
if (require.main === module) start().catch(e => { console.error(e); process.exit(1); });
module.exports = { start, handler, initDb, setupTelegram, PLANS, PAYMENTS, validateInitData, validateTelegramWidget, adminOrderNotification, buyerOrderNotification, botReplyFor, BOT_DESCRIPTION, BOT_SHORT_DESCRIPTION, maintenanceEnvForced, getMaintenance, setMaintenance, maintenanceWithin, pgConnectionString, notifyFreemodelWorkflow, FREEMODEL_WORKFLOW_URL, placeSmmOrder, smmEnabled, publicPlan };
