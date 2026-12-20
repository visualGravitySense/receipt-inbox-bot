const texts = {
  en: {
    start: 'Send me a photo of a receipt, or a PDF. For the best quality, send the photo as a file.',
    denied: (id) => `This bot is private. Your Telegram ID: ${id}. Give it to the bot owner to get access.`,
    saved: '✅ Receipt accepted',
    unsupported: 'I only take receipts: a photo, an image file or a PDF.',
    tooBig: 'This file is over 20 MB. Please send a smaller one.',
    failed: '⚠️ Could not save the receipt. Please send it again later.',
  },
  ru: {
    start: 'Пришлите фото чека или PDF. Чтобы качество было лучше, отправляйте фото как файл.',
    denied: (id) => `Это закрытый бот. Ваш Telegram ID: ${id}. Передайте его владельцу бота, чтобы получить доступ.`,
    saved: '✅ Чек принят',
    unsupported: 'Я принимаю только чеки: фото, картинку файлом или PDF.',
    tooBig: 'Файл больше 20 МБ. Пришлите, пожалуйста, поменьше.',
    failed: '⚠️ Не получилось сохранить чек. Отправьте его ещё раз позже.',
  },
};

export const textsFor = (languageCode = '') =>
  languageCode.startsWith('ru') ? texts.ru : texts.en;
