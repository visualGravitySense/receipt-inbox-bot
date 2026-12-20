import { createHash, timingSafeEqual } from 'node:crypto';
import { deliver } from '../lib/destinations.js';
import { findReceipt, MAX_BYTES } from '../lib/receipt.js';
import { call, download } from '../lib/telegram.js';
import { textsFor } from '../lib/texts.js';

const hash = (value) => createHash('sha256').update(value).digest();

function fromTelegram(request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const actual = request.headers.get('x-telegram-bot-api-secret-token');
  return Boolean(expected && actual) && timingSafeEqual(hash(expected), hash(actual));
}

const isAllowed = (userId) =>
  (process.env.ALLOWED_USER_IDS ?? '').split(',').map((id) => id.trim()).includes(String(userId));

async function handle(message) {
  const t = textsFor(message.from.language_code);
  if (!isAllowed(message.from.id)) return t.denied(message.from.id);
  if (message.text?.startsWith('/start')) return t.start;

  const receipt = findReceipt(message);
  if (!receipt) return t.unsupported;
  if (receipt.size > MAX_BYTES) return t.tooBig;

  try {
    await deliver({
      name: receipt.name,
      type: receipt.type,
      bytes: await download(receipt.fileId),
      caption: message.caption ?? '',
      userId: message.from.id,
      date: new Date(message.date * 1000).toISOString(),
    });
    return t.saved;
  } catch (error) {
    console.error('Receipt failed:', error.message);
    return t.failed;
  }
}

export async function POST(request) {
  if (!fromTelegram(request)) return new Response('Unauthorized', { status: 401 });

  const { message } = await request.json();
  if (message?.from && message.chat.type === 'private') {
    const text = await handle(message);
    try {
      await call('sendMessage', {
        chat_id: message.chat.id,
        text,
        reply_parameters: { message_id: message.message_id, allow_sending_without_reply: true },
      });
    } catch (error) {
      console.error('Reply failed:', error.message);
    }
  }
  // Always 200: the user has been told about a failure, Telegram need not retry.
  return new Response('ok');
}
