import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { GET } from '../api/bot.js';
import { POST } from '../api/telegram.js';

let sent;
let forwarded;
let forwardStatus;

beforeEach(() => {
  sent = [];
  forwarded = [];
  forwardStatus = 200;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  delete process.env.BLOB_STORE_ID;
  Object.assign(process.env, {
    TELEGRAM_BOT_TOKEN: 'TOKEN',
    TELEGRAM_WEBHOOK_SECRET: 'hook',
    ALLOWED_USER_IDS: '7, 42',
    FORWARD_URL: 'https://example.test/in',
    FORWARD_SECRET: 'fwd',
  });
  console.error = () => {};
  globalThis.fetch = async (url, init) => {
    if (url === 'https://example.test/in') {
      forwarded.push(init);
      return new Response('', { status: forwardStatus });
    }
    if (url.includes('/file/botTOKEN/')) return new Response('bytes');
    const method = url.split('/').at(-1);
    if (method === 'sendMessage') sent.push(JSON.parse(init.body));
    const result = { getFile: { file_path: 'photos/1.jpg' }, getMe: { username: 'my_bot' } }[method] ?? {};
    return Response.json({ ok: true, result });
  };
});

const post = (message, secret = 'hook') =>
  POST(new Request('https://bot.test/api/telegram', {
    method: 'POST',
    headers: { 'x-telegram-bot-api-secret-token': secret },
    body: JSON.stringify({
      update_id: 1,
      message: {
        message_id: 5,
        date: 1766000000,
        chat: { id: 42, type: 'private' },
        from: { id: 42, language_code: 'en' },
        ...message,
      },
    }),
  }));

const photo = [
  { file_id: 'small', file_unique_id: 's', file_size: 10 },
  { file_id: 'large', file_unique_id: 'L', file_size: 100 },
];

test('rejects requests without the right secret', async () => {
  assert.equal((await post({ photo }, 'wrong')).status, 401);
  delete process.env.TELEGRAM_WEBHOOK_SECRET;
  assert.equal((await post({ photo }, 'undefined')).status, 401);
  assert.equal(forwarded.length, 0);
});

test('forwards the largest photo with its caption', async () => {
  assert.equal((await post({ photo, caption: 'fuel' })).status, 200);
  const [{ headers, body }] = forwarded;
  assert.equal(headers.authorization, 'Bearer fwd');
  assert.equal(body.get('file').name, '2025-12-17-19-33-20_L.jpg');
  assert.equal(await body.get('file').text(), 'bytes');
  assert.equal(body.get('caption'), 'fuel');
  assert.match(sent[0].text, /accepted/);
});

test('accepts a PDF and refuses other files', async () => {
  await post({ document: { file_id: 'd', file_unique_id: 'D', mime_type: 'application/pdf' } });
  assert.match(forwarded[0].body.get('file').name, /_D\.pdf$/);
  await post({ document: { file_id: 'z', file_unique_id: 'Z', mime_type: 'application/zip' } });
  assert.equal(forwarded.length, 1);
  assert.match(sent[1].text, /only take receipts/);
});

test('refuses files Telegram will not let a bot download', async () => {
  await post({ document: { file_id: 'd', file_unique_id: 'D', mime_type: 'application/pdf', file_size: 21 * 1024 * 1024 } });
  assert.match(sent[0].text, /20 MB/);
  assert.equal(forwarded.length, 0);
});

test('tells a stranger their ID and takes nothing', async () => {
  await post({ photo, from: { id: 9, language_code: 'ru' } });
  assert.match(sent[0].text, /закрытый бот.*ID: 9/);
  assert.equal(forwarded.length, 0);
});

test('an empty allowlist lets nobody in', async () => {
  process.env.ALLOWED_USER_IDS = '';
  await post({ photo });
  assert.equal(forwarded.length, 0);
});

test('never reports success when delivery fails', async () => {
  forwardStatus = 500;
  assert.equal((await post({ photo })).status, 200);
  assert.match(sent[0].text, /Could not save/);
  delete process.env.FORWARD_URL;
  await post({ photo });
  assert.match(sent[1].text, /Could not save/);
});

test('stays silent in groups', async () => {
  await post({ photo, chat: { id: -1, type: 'group' } });
  assert.equal(sent.length + forwarded.length, 0);
});

test('the landing page button leads to the bot', async () => {
  const res = await GET();
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://t.me/my_bot');
});
