# Setup

Telegram accounts are connected through [Unipile](https://www.unipile.com) (API v2), which syncs conversations. The same connection links the account to the server's Telegram bot, which members use to ask Twenty questions. On Twenty Cloud both are already configured: only [Import rules and limits](#import-rules-and-limits) apply there. The rest of this guide is for self-hosted instances and local development.

## Prerequisites

- Node.js (version in `.nvmrc`) and Yarn 4
- A Twenty server on 2.72 or later
- A Unipile application on [dashboardv2.unipile.com](https://dashboardv2.unipile.com)
- A public HTTPS URL reaching the Twenty server, so Unipile and Telegram can deliver webhooks (a tunnel such as `cloudflared tunnel --url http://localhost:3000` in development). Telegram only delivers to ports 443, 80, 88 or 8443 with a valid certificate, and not to IPv6-only hosts.
- The app installed on the workspace that owns its registration: webhooks are routed through that workspace, so they return 404 until it is installed there.

## 1. Configure Unipile

1. In your Unipile application, create an **Account key** (API keys → Account key).
2. Add a webhook endpoint:
   - **URL**: `https://<twenty-server>/webhooks/server/<application-registration-id>/<telegram-webhook-resolver-id>`, where `<application-registration-id>` is the last segment of the app's page URL under **Settings → Developers → Apps → My apps**, and `<telegram-webhook-resolver-id>` is `TELEGRAM_WEBHOOK_RESOLVER_UNIVERSAL_IDENTIFIER` in `src/constants/universal-identifiers.ts`.
   - **Events**: `message.new`, `message.update`, `message.delete`, `message.receipt.read`, `account.status.disconnected`, `account.status.errored`, `account.initial_sync.completed`
   - **Accounts**: leave empty so every connected account is covered.

The WhatsApp and LinkedIn apps can share the same Unipile application: give each app its own webhook endpoint, each one ignores the events of the other providers.

## 2. Create the bot (optional)

Skip this to only sync conversations.

1. In Telegram, open a chat with [@BotFather](https://t.me/BotFather), send `/newbot` and follow the prompts. Copy the token it returns: anyone holding it controls the bot.
2. Leave **Group Privacy** enabled. The bot only handles direct messages.
3. Set the bot's profile in @BotFather with `/setuserpic`, `/setabouttext`, `/setdescription` and `/setcommands` (`start` and `disconnect`), then give members its username: Twenty does not show it, and the bot cannot write to a member who never pressed **Start**.
4. Generate a webhook secret with `openssl rand -hex 32`.

The app registers the bot webhook itself, when it is installed or upgraded and each time a member connects. After rotating the secret, connect one account to put it in use.

## 3. Configure Twenty

Open Telegram under **Settings → Developers → Apps → My apps** and, in the **Config** tab, set these **Server Variables**:

| Variable                     | Value                                                                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UNIPILE_API_KEY`            | The Unipile account key.                                                                                                                              |
| `UNIPILE_WEBHOOK_SECRET`     | The Unipile webhook endpoint's signing secret.                                                                                                        |
| `UNIPILE_HOSTED_AUTH_DOMAIN` | Optional. A hostname verified under Unipile's Custom domains, such as `auth.example.com`, to serve the connection page instead of `auth.unipile.com`. |
| `TELEGRAM_BOT_TOKEN`         | The token from BotFather, or empty without a bot.                                                                                                     |
| `TELEGRAM_WEBHOOK_SECRET`    | 1 to 256 characters among `A-Z`, `a-z`, `0-9`, `_` and `-`.                                                                                           |

Members connect from **Settings → Apps preferences → Telegram**.

## How it works

| Step                   | Logic function                                                                               | What it does                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Connect                | `telegram-authorize`, `telegram-callback`                                                    | Sends the member to Unipile's hosted page, where they scan a QR code from Telegram → Settings → Devices, then confirms the account it returns                                                                                                                                                                                                                                                                                          |
| On connect             | `telegram-on-connect`                                                                        | Creates a private message channel on their Telegram handle, matched on the Person **Telegram** field and bound to the `telegram-messaging` provider, and routes the Unipile account's webhooks to this workspace; then claims the Telegram user id of the Unipile account for this workspace, saves a Telegram User Link to the member, registers the bot webhook and welcomes them. A bot failure is logged and never blocks the sync |
| Unipile webhook        | `telegram-webhook-resolver`, `telegram-handle-webhook-event`                                 | Checks the `unipile-signature` header, ingests new messages, emits the **On message received** and **On message read** triggers, flags a connection whose Telegram session ended                                                                                                                                                                                                                                                       |
| Bot webhook            | `telegram-updates-resolver`, `telegram-update-handler`, `telegram-late-answer`               | Checks Telegram's secret header, routes a direct message to the workspace that claimed its sender and answers it with the Telegram Assistant agent, acting as the linked member                                                                                                                                                                                                                                                        |
| Connection check       | `telegram-check-connection`                                                                  | Reads the Unipile account's status when a member opens their connections                                                                                                                                                                                                                                                                                                                                                               |
| Reply                  | `telegram-send-message`                                                                      | Sends a reply written in Twenty to the conversation's Unipile chat                                                                                                                                                                                                                                                                                                                                                                     |
| Health check           | `telegram-health-check`                                                                      | Shows a banner on the app page when the bot is misconfigured or Telegram failed to deliver updates                                                                                                                                                                                                                                                                                                                                     |
| Upgrade                | `telegram-post-install`                                                                      | Asks members connected with "Log in with Telegram" (before 0.5.0) to add a new Telegram connection and remove the old one, and registers the bot webhook again                                                                                                                                                                                                                                                                         |
| Disconnect, uninstall  | `telegram-on-disconnect`, `telegram-uninstall`, `telegram-remove-user-link`                  | Removes the bot link and frees the Telegram account, deletes the Unipile account, which Unipile bills per connected account. A disconnect keeps the channel and its messages; deleting the synced data or uninstalling deletes them                                                                                                                                                                                                    |
| Failed removal         | `telegram-remove-unipile-account`                                                            | Deletes the Unipile account of a disconnected connection when the disconnect could not, retrying for a day unless the account is connected again                                                                                                                                                                                                                                                                                       |
| Person Telegram handle | `telegram-normalize-handle-on-person-created`, `telegram-normalize-handle-on-person-updated` | Rewrites an `@username` or a `t.me` link as the bare lowercase username, the form participants are stored under, so the person is matched to their messages                                                                                                                                                                                                                                                                            |
| History import         | `telegram-refresh-history-import`                                                            | Checks a running import every 10 minutes: queues lost conversations again and records the run as finished                                                                                                                                                                                                                                                                                                                              |

Participants are identified by their Telegram username (Unipile's `public_identifier`) or, without one, their numeric Telegram user id. The bot recognizes a member by the user id Unipile reports for the account (`user_id`), which is the id the Bot API uses.

Everything that talks to Unipile lives in `src/unipile` and depends on nothing else in the app.

## Import rules and limits

- **People are matched on their Telegram handle.** A message links to the Person whose **Telegram** field holds the sender's username, or their numeric user id when they have no username. A username typed with `@` or as a `t.me` link is rewritten as the bare username. A person stored under their user id who sets a username later is moved to it. In a 1:1 chat, a sender with no matching handle is matched by full name when exactly one Person without a Telegram handle carries it; group members are never matched by name.
- **Shared files are attached up to 25 MB.** Images, videos, voice notes and documents come with their message.
- **Nothing is imported until you choose.** A connection starts on **Selected chats** with no conversation selected. Pick conversations in **Sync → Import**, or choose **Contacts only** or **All chats**.
- **Recent history is imported on its own.** Linking your account imports the 100 most recent conversations for **Contacts only** or **All chats**, or your selected conversations (up to 200) for **Selected chats**, most recent first, and so does reconnecting it or changing what gets imported.
- **Group chats need a contact.** With **All chats** or **Contacts only**, a group is imported once at least one member is already a Person in Twenty.
- **Replies go to existing conversations.** A workflow can start a new conversation with **Send Message**.
- **Settings are per member.** Import, visibility and contact auto-creation live in **Settings → Apps preferences → Telegram → Sync**.
- **One bot link per Telegram account.** On a server, the bot answers a Telegram account in one workspace, for one member. Connecting the account elsewhere still syncs its conversations, but the bot stays with the first link until that connection is removed.

## Workflow triggers

### On message received

Starts a workflow each time the Telegram account picked in the trigger's **Account** input receives a message in a conversation it imports. Messages the member sent and messages from a history import start no run. The steps read `{{trigger.properties.<name>}}`:

| Property                | Value                                                               |
| ----------------------- | ------------------------------------------------------------------- |
| `connectedAccountId`    | Twenty connection ID of the account that received the message       |
| `accountTelegramHandle` | Telegram handle of that account                                     |
| `messageId`             | ID of the Message record                                            |
| `messageThreadId`       | ID of the Message Thread record                                     |
| `senderPersonId`        | ID of the Person linked to the sender, left out when nobody matches |
| `senderTelegramHandle`  | Telegram handle of the sender                                       |
| `isGroupChat`           | Whether the conversation is a group                                 |
| `receivedAt`            | When Telegram received the message                                  |

### On message read

Starts a workflow each time someone reads a message sent by the picked account, in an imported conversation.

| Property                                      | Value                                                               |
| --------------------------------------------- | ------------------------------------------------------------------- |
| `connectedAccountId`, `accountTelegramHandle` | The account that sent the message                                   |
| `messageId`, `messageThreadId`                | The Message record that was read and its conversation               |
| `readerPersonId`                              | ID of the Person linked to the reader, left out when nobody matches |
| `readerTelegramHandle`                        | Telegram handle of the reader                                       |
| `isGroupChat`                                 | Whether the conversation is a group                                 |
| `readAt`                                      | When the message was read                                           |

Runs act as the workflow's creator, and anyone who can build workflows can read the handles.

## Workflow actions

**Send Message** sends text, and optionally files (25 MB in total), to a Telegram username (`@jane_doe`, `t.me/jane_doe`) or numeric user id, in the existing conversation with them or a new one. **Create Group** creates a group with the listed members (comma-separated, or a list) and posts the optional first message. Both have a **Send from** account picker, return `chatId` and `messageId`, and only run as the account's owner.

When **Send from** is empty and several Telegram accounts are available to the run, an action fails and lists them instead of picking one. As AI tools, the actions take the handle of the account to use in `senderAccount`.

## The bot

The bot only answers members whose Telegram account is connected, and acts with that member's permissions, so it can't see or change anything they couldn't in Twenty. Anyone else gets a fixed reply, and their message is not saved.

> Answers are generated by AI and can be inaccurate. Check important details in Twenty before acting on them.

It reads one photo or PDF per message (up to 10 MB), remembers the last 10 questions of a chat, says when an answer takes long and sends it when ready, and lets you rate each answer. Each question and its answer is saved as a Telegram Assistant Request. Answers use AI credits on the model's token usage. Sending `/disconnect` or blocking the bot unlinks the account from the bot, and sending `/start` links it again. Members with the roles permission can unlink any account from the app settings; the bot then links again only the next time the account is connected. Conversations keep syncing either way.

## Development

```bash
yarn install
twenty app dev --create
```

- `yarn lint`, `yarn typecheck`
- `yarn test:unit` — unit tests
- `yarn test` — integration tests, against the server in `TWENTY_API_URL`

## Troubleshooting

- **New messages do not arrive**: Unipile needs a webhook endpoint of its own for this app, pointing at `telegram-webhook-resolver`. Check its deliveries in the Unipile dashboard, then `twenty app logs --name telegram-handle-webhook-event`.
- **Messages land on no Person**: fill the Person's **Telegram** field with the username, without `@`, or the numeric user id.
- **The bot does not answer**: check both bot variables, then `curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/getWebhookInfo"`; `last_error_message` reports delivery failures. A 401 means the secret Telegram holds differs from `TELEGRAM_WEBHOOK_SECRET`: connect an account to register it again.
- **The bot stays silent after connecting**: Telegram may not let the bot write first. Open the bot's chat in Telegram and press **Start**.
- **"Sync failed" on a connection**: connecting could not finish, or its Telegram session ended. Fix the cause, then choose **Reconnect** in the connection's menu.
- **The bot does not know a connected member**: the account is linked to the bot in another workspace or for another member, it sent `/disconnect` or blocked the bot (send `/start` to link it again), or it was unlinked from the app's **Settings** tab. The app logs say `bot not linked` on connect.
- **Every reconnection adds an account in Unipile**: remove the stale ones from the Unipile dashboard; each is billed.
