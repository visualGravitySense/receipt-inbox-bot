// Downloads new receipts from Vercel Blob. Usage: npm run pull -- <folder>
import { existsSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { get, list } from '@vercel/blob';

const folder = process.argv[2] ?? 'receipts';
await mkdir(folder, { recursive: true });

let saved = 0;
let cursor;
do {
  const page = await list({ prefix: 'receipts/', cursor });
  for (const { pathname } of page.blobs) {
    const target = join(folder, basename(pathname));
    if (existsSync(target)) continue;
    const result = await get(pathname, { access: 'private' });
    if (!result?.stream) throw new Error(`Could not download ${pathname}`);
    // Write under a temporary name so an interrupted run leaves no broken receipt.
    await writeFile(`${target}.part`, result.stream);
    await rename(`${target}.part`, target);
    console.log(target);
    saved += 1;
  }
  cursor = page.cursor;
} while (cursor);
console.log(`New receipts: ${saved}`);
