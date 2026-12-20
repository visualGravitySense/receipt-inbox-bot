const API = 'https://api.telegram.org';

const token = () => {
  const value = process.env.TELEGRAM_BOT_TOKEN;
  if (!value) throw new Error('TELEGRAM_BOT_TOKEN is not set');
  return value;
};

export async function call(method, params = {}) {
  const res = await fetch(`${API}/bot${token()}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}

export async function download(fileId) {
  const { file_path: path } = await call('getFile', { file_id: fileId });
  const res = await fetch(`${API}/file/bot${token()}/${path}`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Telegram file download: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
