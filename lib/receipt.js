// Bots cannot download files larger than this from Telegram.
export const MAX_BYTES = 20 * 1024 * 1024;

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'application/pdf': 'pdf',
};

/** Picks the receipt file out of a Telegram message, or returns null. */
export function findReceipt(message) {
  let file;
  let type;
  if (message.photo?.length) {
    file = message.photo.at(-1); // sizes are sorted, the last one is the largest
    type = 'image/jpeg';
  } else if (EXTENSIONS[message.document?.mime_type]) {
    file = message.document;
    type = file.mime_type;
  } else {
    return null;
  }

  // The name depends only on the message, so a repeated delivery of the same
  // update overwrites the file instead of creating a duplicate.
  const stamp = new Date(message.date * 1000).toISOString().slice(0, 19).replace(/[T:]/g, '-');
  return {
    fileId: file.file_id,
    size: file.file_size ?? 0,
    type,
    name: `${stamp}_${file.file_unique_id}.${EXTENSIONS[type]}`,
  };
}
