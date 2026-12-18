# Setup

WhatsApp accounts are connected through [Unipile](https://www.unipile.com) (API v2). On Twenty Cloud this is already configured: only [Import rules and limits](#import-rules-and-limits) apply there. The rest of this guide is for self-hosted instances and local development.

## Prerequisites

- Node.js (version in `.nvmrc`) and Yarn 4
- A Twenty server on 2.72 or later
- A Unipile application on [dashboardv2.unipile.com](https://dashboardv2.unipile.com)
- A public HTTPS URL reaching the Twenty server, so Unipile can deliver webhooks (a tunnel such as `cloudflared tunnel --url http://localhost:3000` in development)

## 1. Configure Unipile

1. In your Unipile application, create an **Account key** (API keys → Account key). A service key also works but grants more than the app needs.
2. Add a webhook endpoint:
   - **URL**: `https://<twenty-server>/webhooks/server/<application-registration-id>/c667f8d9-3b73-4319-b655-ccc0293631ec`, where `<application-registration-id>` is the last segment of the app's page URL under **Settings → Developers → Apps → My apps** (`/settings/developers/apps/<application-registration-id>`). URLs without the registration id are deprecated and will stop resolving.
   - **Events**: `message.new`, `message.update`, `message.delete`, `message.receipt.read`, `account.status.disconnected`, `account.status.errored`, `account.initial_sync.completed`
   - **Accounts**: leave empty so every connected account is covered, including future ones.

The LinkedIn app can share the same Unipile application: give each app its own webhook endpoint, each one ignores the events of the other provider.

## 2. Configure Twenty

1. Install the app on its owner workspace; the webhook URL only answers once it is installed there.
2. Open WhatsApp under **Settings → Developers → Apps → My apps** and, in the **Config** tab, set these **Server Variables**:
   - `UNIPILE_API_KEY`: the Unipile account key
   - `UNIPILE_WEBHOOK_SECRET`: the webhook endpoint's signing secret
   - `UNIPILE_HOSTED_AUTH_DOMAIN` (optional): a hostname verified under Unipile's Custom domains, such as `auth.example.com`, to serve the connection page instead of `auth.unipile.com`
3. Members connect from **Settings → Apps preferences → WhatsApp**.

## How it works

| Step | Logic function | What it does |
| --- | --- | --- |
| Connect | `whatsapp-authorize`, `whatsapp-callback` | Sends the member to Unipile's hosted page, restricted to the QR code they scan from WhatsApp → Linked devices, then confirms the account it returns |
| On connect | `whatsapp-on-connect` | Creates a private message channel on the member's phone number, matched on the Person **Phones** field and bound to the `whatsapp-messaging` provider, and routes the Unipile account's webhooks to this workspace |
| Webhook | `whatsapp-webhook-resolver` | Checks the `unipile-signature` header and dispatches the event to the workspace that connected the account |
| New message, read receipt | `whatsapp-handle-webhook-event` | Ingests the message into the member's channel and emits the **On message received** and **On message read** triggers; flags the connection when the device is unlinked from the phone (a transient Unipile error only shows the interrupted banner); imports the history again once WhatsApp has handed it over |
| Connection check | `whatsapp-check-connection` | Reads the Unipile account's status when a member opens their connections, and shows a banner when it is signed out or interrupted |
| Reply | `whatsapp-send-message` | Sends a reply written in Twenty to the conversation's Unipile chat; the `message.new` webhook that follows is de-duplicated on the returned message id |
| Upgrade | `whatsapp-post-install` | Keeps connections that never saved an import policy on the default they had: **All chats** before 0.2.0, **Contacts only** before 1.2.0 |
| Disconnect, uninstall | `whatsapp-on-disconnect`, `whatsapp-uninstall` | Deletes the Unipile account, which Unipile bills per connected account. A disconnect keeps the channel and its messages; deleting the synced data or uninstalling deletes them |
| Failed removal | `whatsapp-remove-unipile-account` | Deletes the Unipile account of a disconnected connection when the disconnect could not, retrying for a day unless the account is connected again |
| History import | `whatsapp-refresh-history-import` | Checks a running import every 10 minutes while nobody has the settings open: queues lost conversations again and records the run as finished |

Participants are identified by their phone number, read from the `public_identifier` Unipile exposes or from a `…@s.whatsapp.net` id. Participants WhatsApp only identifies by a `…@lid` id have no known number and are left out.

Everything that talks to Unipile lives in `src/unipile` and depends on nothing else in the app, so it can be shared with other Unipile-backed apps.

## Import rules and limits

- **Shared files are attached up to 25 MB.** Images, videos, voice notes and documents come with their message.
- **People are matched on their phone number.** A message links to the Person whose **Phones** field holds the sender's number, calling code included. Add the number to a Person and their messages link to it.
- **Hidden numbers are left out.** WhatsApp does not always share a participant's phone number, mostly in groups. Those participants are skipped, and a chat where nobody's number is known is not imported.
- **Replies go to existing conversations.** You can reply from Twenty to any imported conversation, with files totaling up to 25 MB per reply once message attachments are enabled on your workspace. A workflow can start a new conversation with **Send Message**.
- **Nothing is imported until you choose.** WhatsApp mixes personal and work conversations, so a connection starts on **Selected chats** with no conversation selected. Pick conversations in **Import**, or choose **Contacts only** or **All chats**. Connections made before 1.2.0 keep the default they had: **All chats** before 0.2.0, **Contacts only** after.
- **Recent history is imported on its own.** Linking your account imports the 100 most recent conversations for **Contacts only** or **All chats**, or your selected conversations (up to 200) for **Selected chats**, most recent first, and so does reconnecting it or changing what gets imported (import, contact auto-creation). Right after linking, WhatsApp is still handing over your history: the import waits for it, for 30 minutes at most, and runs again if the history only arrives later.
- **You can pick the conversations to import.** In **Import**, choose **Selected chats** and tick the conversations Twenty should bring in: only those are imported, new messages and history alike, whoever is in them. The list shows your 200 most recent conversations at most, and up to 200 can be selected.
- **Group chats need a contact.** With **All chats** or **Contacts only**, a group is imported once at least one member is already a Person in Twenty.
- **A group conversation shows on every member.** Each message of a group is linked to its known-number members, up to Twenty's participant limit. When contact auto-creation applies, a Person is created for every one of those members; a member WhatsApp only knows by their number is named after that number. Members of groups imported earlier are linked the next time the history is imported.
- **Keep your phone online.** WhatsApp unlinks devices of a phone that stays offline for too long; the connection then asks to be reconnected with a new QR code.
- **Settings are per member.** Import, visibility and contact auto-creation live in **Settings → Apps preferences → WhatsApp → Sync** and apply to your own connection.

## Workflow triggers

Pick them under **Apps** when choosing a workflow trigger.

### On message received

**On message received** starts a workflow each time the WhatsApp account picked in the trigger's **Account** input receives a message in a conversation it imports. Messages the member sent do not start it.

The steps read `{{trigger.properties.<name>}}`:

| Property | Value |
|---|---|
| `connectedAccountId` | Twenty connection ID of the account that received the message |
| `accountPhoneNumber` | Phone number of that account, such as `+33611111111` |
| `messageId` | ID of the Message record |
| `messageThreadId` | ID of the Message Thread record the message belongs to |
| `senderPersonId` | ID of the Person linked to the sender, left out when nobody matches |
| `senderPhoneNumber` | Phone number of the sender |
| `isGroupChat` | Whether the conversation is a group |
| `receivedAt` | When WhatsApp received the message |

A workflow cannot be activated without an account. To narrow further, add conditions under the trigger's **Conditions**; messages that do not match start no run.

- **Only new messages start it.** Messages brought in by a history import start no run, however recent.
- **A message starts a workflow once.** When WhatsApp delivers the same new message again, it does not start the workflow a second time.
- **Workflows see the phone numbers.** Anyone who can build workflows in the workspace can read the sender's number, even for conversations that stay private on timelines.
- **Runs act as the workflow's creator.** A WhatsApp workflow action in it can only send from the creator's own account.

### On message read

**On message read** starts a workflow each time someone reads a message sent by the WhatsApp account picked in the trigger's **Account** input. Only messages imported into Twenty count: a conversation that is not imported starts no run.

| Property | Value |
|---|---|
| `connectedAccountId`, `accountPhoneNumber` | The account that sent the message, as in **On message received** |
| `messageId` | The Message record that was read |
| `messageThreadId` | The conversation the message belongs to |
| `readerPersonId` | ID of the Person linked to the reader, left out when nobody matches |
| `readerPhoneNumber` | Phone number of the reader, left out when WhatsApp hides it |
| `isGroupChat` | Whether the conversation is a group |
| `readAt` | When the message was read |

As with **On message received**, a workflow cannot be activated without an account, conditions narrow it further, the reader's number is visible to workflow builders, and runs act as the workflow's creator. In a group conversation, each member who reads the message starts a run; each reader starts it once per message.

- **Readers must share their read receipts.** WhatsApp sends no receipt for someone who turned them off.
- **A receipt can come before its message.** A receipt that arrives before its message is imported is tried again for about half an hour. A receipt for a message Twenty never imports, such as one in a chat with nobody in Twenty, starts nothing.

## Workflow actions

**Send Message** sends text, and optionally files from its **Attachments** input (25 MB in total, like replies sent from Twenty), to a phone number, in the existing conversation with it or in a new one. **Create Group** creates a group named as given with the listed phone numbers (comma-separated, or a list), and posts the optional first message. Both take numbers in international form (`+33 6 12 34 56 78`), have a **Send from** account picker listing the WhatsApp accounts of the member configuring the step, with an **Add account** row that opens the app's preferences, and return `chatId` and `messageId`.

- **They only run as the account's owner.** A workflow launched manually runs as the member who launched it; one started by a record, schedule, webhook or app trigger runs as the member who created it. The actions fail in a workflow created by someone else, in one whose creator was removed, and in a workflow shipped by an app.
- **Several accounts need a choice.** When **Send from** is empty and several WhatsApp accounts are available to the run, an action fails and lists them instead of picking one. As AI tools, the actions take the handle of the account to use in `senderAccount`.
- **WhatsApp watches outreach.** A recent account can be restricted after a few new conversations, and so can one sending many messages nobody answers. Space out sends and favour people who already talk with the account.
- **Groups follow members' privacy settings.** WhatsApp can refuse to add someone who only lets their contacts add them to groups.

## Development

```bash
yarn install
twenty app dev --create
```

- `yarn lint` — lint with oxlint
- `yarn typecheck` — type-check
- `yarn test:unit` — unit tests
- `yarn test` — integration tests, against the server in `TWENTY_API_URL`

## Troubleshooting

- **New messages do not arrive**: Unipile must have a webhook endpoint of its own for this app, pointing at `whatsapp-webhook-resolver`; the LinkedIn app's endpoint answers `Not a LinkedIn event` to WhatsApp deliveries. Check the endpoint's deliveries in the Unipile dashboard, then watch `twenty app logs --name whatsapp-handle-webhook-event`: an event that is not imported logs why.
- **The webhook answers `No workspace claims this account`**: the account's connection hook did not finish. Disconnect and reconnect WhatsApp.
- **Messages land on no Person**: the Person's **Phones** field must hold the participant's number with its calling code (`+33 6 12 34 56 78`).
- **The connection fails with `shows no phone number`**: Unipile returned neither a phone number nor a `…@s.whatsapp.net` id for the account; check the account in the Unipile dashboard.
- **Every reconnection adds an account in Unipile**: remove the stale ones from the Unipile dashboard; each is billed.
