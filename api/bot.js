import { call } from '../lib/telegram.js';

/** Sends visitors of the landing page to this deployment's bot. */
export async function GET() {
  try {
    const { username } = await call('getMe');
    return new Response(null, {
      status: 302,
      headers: { location: `https://t.me/${username}`, 'cache-control': 'public, s-maxage=3600' },
    });
  } catch (error) {
    console.error('getMe failed:', error.message);
    return new Response('The bot is not configured yet.', { status: 503 });
  }
}
