import { put } from '@vercel/blob';

const storageEnabled = () => process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID;

async function store({ name, type, bytes }) {
  await put(`receipts/${name}`, bytes, {
    access: 'private',
    contentType: type,
    allowOverwrite: true,
  });
}

async function forward({ name, type, bytes, caption, userId, date }) {
  const form = new FormData();
  form.set('file', new Blob([bytes], { type }), name);
  form.set('caption', caption);
  form.set('user_id', String(userId));
  form.set('date', date);

  const secret = process.env.FORWARD_SECRET;
  const res = await fetch(process.env.FORWARD_URL, {
    method: 'POST',
    headers: secret ? { authorization: `Bearer ${secret}` } : {},
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`FORWARD_URL answered HTTP ${res.status}`);
}

/** Sends the receipt everywhere that is configured. Throws if any of it fails. */
export async function deliver(receipt) {
  const jobs = [];
  if (storageEnabled()) jobs.push(store(receipt));
  if (process.env.FORWARD_URL) jobs.push(forward(receipt));
  if (!jobs.length) throw new Error('No destination: connect a Blob store or set FORWARD_URL');
  await Promise.all(jobs);
}
