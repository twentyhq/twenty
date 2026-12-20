# Setup

Messenger accounts are connected through [Unipile](https://www.unipile.com) (API v2), as Unipile `facebook` accounts limited to the `messaging` product: the member's own Messenger inbox, not the inboxes of the Facebook Pages they administer. On Twenty Cloud this is already configured: only [Import rules and limits](#import-rules-and-limits) apply there. The rest of this guide is for self-hosted instances and local development.

## Prerequisites

- Node.js (version in `.nvmrc`) and Yarn 4
- A Twenty server on 2.72 or later
- A Unipile application on [dashboardv2.unipile.com](https://dashboardv2.unipile.com)
- A public HTTPS URL reaching the Twenty server, so Unipile can deliver webhooks (a tunnel such as `cloudflared tunnel --url http://localhost:3000` in development)

## 1. Configure Unipile

1. In your Unipile application, create an **Account key** (API keys → Account key). A service key also works but grants more than the app needs.
2. Add a webhook endpoint:
   - **URL**: `https://<twenty-server>/webhooks/server/<application-registration-id>/8816a47d-0056-4c81-8cce-b3416e2dd32a`, where `<application-registration-id>` is the last segment of the app's page URL under **Settings → Developers → Apps → My apps** (`/settings/developers/apps/<application-registration-id>`). URLs without the registration id are deprecated and will stop resolving.
   - **Events**: `message.new`, `message.update`, `message.delete`, `message.receipt.read`, `account.status.disconnected`, `account.status.errored`, `account.initial_sync.completed`
   - **Accounts**: leave empty so every connected account is covered, including future ones.

The LinkedIn and WhatsApp apps can share the same Unipile application: give each app its own webhook endpoint, each one ignores the events of the other provider.

## 2. Configure Twenty

1. Install the app on its owner workspace; the webhook URL only answers once it is installed there.
2. Open Messenger under **Settings → Developers → Apps → My apps** and, in the **Config** tab, set these **Server Variables**:
   - `UNIPILE_API_KEY`: the Unipile account key
   - `UNIPILE_WEBHOOK_SECRET`: the webhook endpoint's signing secret
   - `UNIPILE_HOSTED_AUTH_DOMAIN` (optional): a hostname verified under Unipile's Custom domains, such as `auth.example.com`, to serve the connection page instead of `auth.unipile.com`
3. Members connect from **Settings → Apps preferences → Messenger**.

## How it works

| Step | Logic function | What it does |
| --- | --- | --- |
| Connect | `messenger-authorize`, `messenger-callback` | Sends the member to Unipile's hosted page, where they sign in to Facebook (two-factor code included), then confirms the account it returns |
| On connect | `messenger-on-connect` | Creates a private message channel on the member's Messenger profile, matched on the Person **Messenger** field the app adds and bound to the `messenger-messaging` provider, and routes the Unipile account's webhooks to this workspace |
| Webhook | `messenger-webhook-resolver` | Checks the `unipile-signature` header and dispatches the event to the workspace that connected the account |
| New message, read receipt | `messenger-handle-webhook-event` | Ingests the message into the member's channel and emits the **On message received** and **On message read** triggers; flags the connection when Messenger signs it out (a transient Unipile error only shows the interrupted banner); imports the history again once Messenger has handed it over |
| Connection check | `messenger-check-connection` | Reads the Unipile account's status when a member opens their connections, and shows a banner when it is signed out or interrupted |
| Reply | `messenger-send-message` | Sends a reply written in Twenty to the conversation's Unipile chat; the `message.new` webhook that follows is de-duplicated on the returned message id |
| Disconnect, uninstall | `messenger-on-disconnect`, `messenger-uninstall` | Deletes the Unipile account, which Unipile bills per connected account. A disconnect keeps the channel and its messages; deleting the synced data or uninstalling deletes them |
| Failed removal | `messenger-remove-unipile-account` | Deletes the Unipile account of a disconnected connection when the disconnect could not, retrying for a day unless the account is connected again |
| Person Messenger link | `messenger-normalize-profile-on-person-created`, `messenger-normalize-profile-on-person-updated` | Rewrites an `m.me`, `messenger.com/t` or `profile.php` link as `https://www.facebook.com/<username>`, the form participants are stored under, so the person is matched to their messages |
| History import | `messenger-refresh-history-import` | Checks a running import every 10 minutes while nobody has the settings open: queues lost conversations again and records the run as finished |

Participants are identified by their Facebook profile, `https://www.facebook.com/<username>`, built from the `public_identifier` or `profile_url` Unipile exposes; a profile without a username keeps its numeric Facebook id in place of one. Participants Unipile gives neither are left out.

Everything that talks to Unipile lives in `src/unipile` and depends on nothing else in the app, so it can be shared with other Unipile-backed apps.

## Import rules and limits

- **Shared files are attached up to 25 MB.** Images, videos, voice notes and documents come with their message.
- **Unipile limits attachment downloads per account (100 a day so far).** The history import stops at 90% of the limit Unipile reports until its window resets, so files sent live still come through; older files past that are imported without their attachment.
- **People are matched on their Messenger profile.** The app adds a **Messenger** field to People. A message links to the Person whose **Messenger** field holds the sender's profile, as its main or one of its other links, typed as a link (`facebook.com/twentycrm`, `facebook.com/profile.php?id=<id>`, `messenger.com/t/twentycrm` or `m.me/twentycrm`) in any case. Add the profile to a Person and their messages link to it. Otherwise the app looks for the only Person with the same first and last name (case and accents ignored) and no Messenger profile yet, and saves the profile on them; homonyms are left unmatched.
- **Hidden usernames are left out.** When Unipile does not share a participant's username, that participant is skipped, and a chat where nobody's username is known is not imported.
- **Replies go to existing conversations.** You can reply from Twenty to any imported conversation, with files totaling up to 25 MB per reply once message attachments are enabled on your workspace. A workflow can start a new conversation with **Send Message**.
- **Nothing is imported until you choose.** Messenger mixes personal and work conversations, so a connection starts on **Selected chats** with no conversation selected. Pick conversations in **Import**, or choose **Contacts only** or **All chats**.
- **Recent history is imported on its own.** Linking your account imports the 100 most recent conversations for **Contacts only** or **All chats**, or your selected conversations (up to 200) for **Selected chats**, most recent first, and so does reconnecting it or changing what gets imported (import, contact auto-creation). Right after linking, Messenger is still handing over your history: the import waits for it, for 30 minutes at most, and runs again if the history only arrives later.
- **You can pick the conversations to import.** In **Import**, choose **Selected chats** and tick the conversations Twenty should bring in: only those are imported, new messages and history alike, whoever is in them. The list shows your 200 most recent conversations at most, and up to 200 can be selected.
- **Group chats need a contact.** With **All chats** or **Contacts only**, a group is imported once at least one member is already a Person in Twenty.
- **A group conversation shows on every member.** Each message of a group is linked to its members with a known username, up to Twenty's participant limit. When contact auto-creation applies, a Person is created for every one of those members; a member whose profile has no name is named after their `@username`. Members of groups imported earlier are linked the next time the history is imported.
- **Messenger can sign you out.** A password change, a security check or a new two-factor challenge signs the connection out; it then asks to be reconnected.
- **Settings are per member.** Import, visibility and contact auto-creation live in **Settings → Apps preferences → Messenger → Sync** and apply to your own connection.

## Workflow triggers

Pick them under **Apps** when choosing a workflow trigger.

### On message received

**On message received** starts a workflow each time the Messenger account picked in the trigger's **Account** input receives a message in a conversation it imports. Messages the member sent do not start it.

The steps read `{{trigger.properties.<name>}}`:

| Property | Value |
|---|---|
| `connectedAccountId` | Twenty connection ID of the account that received the message |
| `accountUsername` | Username of that account, such as `@twentycrm` |
| `messageId` | ID of the Message record |
| `messageThreadId` | ID of the Message Thread record the message belongs to |
| `senderPersonId` | ID of the Person linked to the sender, left out when nobody matches |
| `senderUsername` | Username of the sender, such as `@ada.lovelace` |
| `isGroupChat` | Whether the conversation is a group |
| `receivedAt` | When Messenger received the message |

A workflow cannot be activated without an account. To narrow further, add conditions under the trigger's **Conditions**; messages that do not match start no run.

- **Only new messages start it.** Messages brought in by a history import start no run, however recent.
- **A message starts a workflow once.** When Messenger delivers the same new message again, it does not start the workflow a second time.
- **Workflows see the usernames.** Anyone who can build workflows in the workspace can read the sender's username, even for conversations that stay private on timelines.
- **Runs act as the workflow's creator.** A Messenger workflow action in it can only send from the creator's own account.

### On message read

**On message read** starts a workflow each time someone reads a message sent by the Messenger account picked in the trigger's **Account** input. Only messages imported into Twenty count: a conversation that is not imported starts no run.

| Property | Value |
|---|---|
| `connectedAccountId`, `accountUsername` | The account that sent the message, as in **On message received** |
| `messageId` | The Message record that was read |
| `messageThreadId` | The conversation the message belongs to |
| `readerPersonId` | ID of the Person linked to the reader, left out when nobody matches |
| `readerUsername` | Username of the reader, left out when Messenger does not tell who read it |
| `isGroupChat` | Whether the conversation is a group |
| `readAt` | When the message was read |

As with **On message received**, a workflow cannot be activated without an account, conditions narrow it further, the reader's username is visible to workflow builders, and runs act as the workflow's creator. In a group conversation, each member who reads the message starts a run; each reader starts it once per message.

- **Readers must share their read receipts.** Messenger sends no receipt for someone who turned them off.
- **A receipt can come before its message.** A receipt that arrives before its message is imported is tried again for about half an hour. A receipt for a message Twenty never imports, such as one in a chat with nobody in Twenty, starts nothing.

## Workflow actions

**Send Message** sends a direct message, and optionally files from its **Attachments** input (25 MB in total, like replies sent from Twenty), to a Facebook username (`@twentycrm`, `twentycrm` or the profile link), in the existing conversation with it or in a new one. It has a **Send from** account picker listing the Messenger accounts of the member configuring the step, with an **Add account** row that opens the app's preferences, and returns `chatId` and `messageId`.

- **It only runs as the account's owner.** A workflow launched manually runs as the member who launched it; one started by a record, schedule, webhook or app trigger runs as the member who created it. The action fails in a workflow created by someone else, in one whose creator was removed, and in a workflow shipped by an app.
- **Several accounts need a choice.** When **Send from** is empty and several Messenger accounts are available to the run, the action fails and lists them instead of picking one. As an AI tool, it takes the handle of the account to use in `senderAccount`.
- **Messenger watches outreach.** A recent account can be restricted after a few new conversations, and so can one sending many messages nobody answers. Messages to people who are not Facebook friends with the account land in their message requests. Space out sends and favour people who already talk with the account.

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

- **New messages do not arrive**: Unipile must have a webhook endpoint of its own for this app, pointing at `messenger-webhook-resolver`; the LinkedIn app's endpoint answers `Not a LinkedIn event` to Messenger deliveries. Check the endpoint's deliveries in the Unipile dashboard, then watch `twenty app logs --name messenger-handle-webhook-event`: an event that is not imported logs why.
- **The webhook answers `No workspace claims this account`**: the account's connection hook did not finish. Disconnect and reconnect Messenger.
- **Messages land on no Person**: the Person's **Messenger** field must hold the participant's Facebook profile link (`facebook.com/<username>`).
- **The connection fails with `exposes no Messenger username`**: Unipile returned no Facebook profile for the account; check the account in the Unipile dashboard.
- **Every reconnection adds an account in Unipile**: remove the stale ones from the Unipile dashboard; each is billed.
