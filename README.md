# Receipt Inbox Bot

A small Telegram bot that collects receipts. Send it a photo or a PDF, and it saves the file to private storage, sends it to your own endpoint, or does both. It does not read the receipts: that is the job of whatever comes next.

It runs on Vercel as two functions and one static page. [Описание на русском](README.ru.md)

```
Telegram ──► /api/telegram ──┬──► Vercel Blob (private) ──► npm run pull ──► your folder
                             └──► FORWARD_URL (n8n, Make, your API)
```

## Set up

1. **Create a bot** with [@BotFather](https://t.me/BotFather) and keep the token.
2. **Import this repository into Vercel.**
3. **Connect storage.** In the Vercel project, open Storage, create a Blob store with **private** access and connect it. Skip this if you only use `FORWARD_URL`.
4. **Add the environment variables** below in the project settings, then redeploy.
5. **Connect Telegram** from your computer (Node.js 22 or newer):

   ```sh
   npm install
   npx vercel link
   npx vercel env pull .env.local
   npm run webhook -- https://your-project.vercel.app
   ```

6. **Let yourself in.** Send `/start` to the bot. It replies with your Telegram ID. Put it in `ALLOWED_USER_IDS` and redeploy.

| Variable | Required | Meaning |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | yes | Token from BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | yes | Random string that proves a request came from Telegram: letters, digits, `_`, `-` |
| `ALLOWED_USER_IDS` | yes | Comma-separated Telegram IDs. Empty means nobody can send receipts |
| `FORWARD_URL` | no | Every file is also sent here |
| `FORWARD_SECRET` | no | Sent to `FORWARD_URL` as `Authorization: Bearer …` |

Variables marked *Sensitive* in Vercel come back empty from `env pull`. Fill those in by hand in `.env.local`.

## Get the receipts

**Into a folder:** `npm run pull -- path/to/folder` downloads files that are not there yet. Nothing is deleted from storage. If access is refused, refresh the credentials with `npx vercel env pull .env.local`.

**Into your service:** `FORWARD_URL` receives a `multipart/form-data` POST with `file`, `caption`, `user_id` and `date`. Answer with a 2xx status; anything else makes the bot ask the user to send the receipt again. The same receipt may arrive more than once, so use the file name to spot repeats.

## Good to know

- Accepted: photos, JPEG, PNG, WebP, HEIC and PDF, up to 20 MB (a Telegram limit for bots).
- Telegram compresses photos. Send small print as a file.
- The bot only works in private chats.
- Receipts are personal data. Each person should run their own copy.

## Development

```sh
npm install
npm test
```

## License

[MIT](LICENSE)
