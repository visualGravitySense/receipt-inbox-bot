// Usage: npm run webhook -- https://your-project.vercel.app
import { call } from '../lib/telegram.js';

const site = process.argv[2];
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!site?.startsWith('https://')) {
  console.error('Usage: npm run webhook -- https://your-project.vercel.app');
  process.exit(1);
}
if (!secret) {
  console.error('TELEGRAM_WEBHOOK_SECRET is not set in .env.local');
  process.exit(1);
}

const url = new URL('/api/telegram', site).href;
await call('setWebhook', { url, secret_token: secret, allowed_updates: ['message'] });
const { username } = await call('getMe');
console.log(`Done: https://t.me/${username} now sends messages to ${url}`);
