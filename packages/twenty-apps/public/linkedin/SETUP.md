# Setup

LinkedIn accounts are connected through [Unipile](https://www.unipile.com) (API v2). On Twenty Cloud this is already configured: only [Import rules and limits](#import-rules-and-limits) apply there. The rest of this guide is for self-hosted instances and local development.

## Prerequisites

- Node.js (version in `.nvmrc`) and Yarn 4
- A Twenty server on 2.64 or later
- A Unipile application on [dashboardv2.unipile.com](https://dashboardv2.unipile.com)
- A public HTTPS URL reaching the Twenty server, so Unipile can deliver webhooks (a tunnel such as `cloudflared tunnel --url http://localhost:3000` in development)

## 1. Configure Unipile

1. In your Unipile application, create an **Account key** (API keys → Account key). A service key also works but grants more than the app needs.
   Optionally, also create a **Service key** (API keys → Service key). With it, each workspace links its accounts in its own Unipile Scope, so the same LinkedIn account can be connected in several workspaces. Without it, Unipile refuses an account already connected in another workspace with `Account already exists`.
2. Add a webhook endpoint:
   - **URL**: `https://<twenty-server>/webhooks/server/<application-registration-id>/67c42401-744a-4cc6-afd8-ba9f5accded3`, where `<application-registration-id>` is the last segment of the app's page URL under **Settings → Developers → Apps → My apps** (`/settings/developers/apps/<application-registration-id>`). URLs without the registration id are deprecated and will stop resolving.
   - **Events**: `message.new`, `message.receipt.read`, `relation.new`, `account.status.disconnected`, `account.status.errored`
   - **Accounts**: leave empty so every connected account is covered, including future ones.

The WhatsApp app can share the same Unipile application: give each app its own webhook endpoint, each one ignores the events of the other provider.

## 2. Configure Twenty

1. Install the app on its owner workspace; the webhook URL only answers once it is installed there.
2. Open LinkedIn under **Settings → Developers → Apps → My apps** and, in the **Config** tab, set these **Server Variables**:
   - `UNIPILE_API_KEY`: the Unipile account key
   - `UNIPILE_SERVICE_API_KEY` (optional): the Unipile service key
   - `UNIPILE_WEBHOOK_SECRET`: the webhook endpoint's signing secret
3. Members connect from **Settings → Apps preferences → LinkedIn**.

## How it works

| Step | Logic function | What it does |
| --- | --- | --- |
| Connect | `linkedin-authorize`, `linkedin-callback` | Sends the member to Unipile's hosted sign-in, then confirms the account it returns |
| On connect | `linkedin-on-connect` | Creates a private message channel matched on the Person **LinkedIn** field and bound to the `linkedin-messaging` provider, and routes the Unipile account's webhooks to this workspace |
| Webhook | `linkedin-webhook-resolver` | Checks the `unipile-signature` header and dispatches the event to the workspace that connected the account |
| New message, read receipt, new connection | `linkedin-handle-webhook-event` | Ingests the message into the member's channel, emits the **LinkedIn Message Read** and **LinkedIn New Connection** triggers, and flags the connection when LinkedIn signs the account out |
| Connection check | `linkedin-check-connection` | Reads the Unipile account's status when a member opens their connections, and shows a banner when it is signed out or interrupted |
| Reply | `linkedin-send-message` | Sends a reply written in Twenty to the conversation's Unipile chat; the `message.new` webhook that follows is de-duplicated on the returned message id |
| Install, upgrade | `linkedin-post-install` | Binds channels connected before replies existed to the `linkedin-messaging` provider, and keeps connections made before 1.2.0 on **All chats**, their import policy until **Selected chats** became the default |
| Disconnect, uninstall | `linkedin-on-disconnect`, `linkedin-uninstall` | Deletes the channel and the Unipile account, which Unipile bills per connected account |

Unipile only exposes internal `ACo…` profile ids on messages, so the app looks up each participant's public profile URL once and caches it. LinkedIn limits profile lookups to roughly 100 a day per account.

Everything that talks to Unipile lives in `src/unipile` and depends on nothing else in the app, so it can be shared with other Unipile-backed apps.

## Import rules and limits

- **Shared files are attached up to 25 MB.** Images, videos, voice notes and documents come with their message.
- **Replies go to existing conversations.** You can reply from Twenty to any imported conversation, with files totaling up to 25 MB per reply once message attachments are enabled on your workspace. Starting a new conversation happens on LinkedIn.
- **Nothing is imported until you choose.** A connection starts on **Selected chats** with no conversation selected. Pick conversations in **Import**, or choose **All chats** or **Contacts only**. Connections made before 1.2.0 stay on **All chats**.
- **Recent history is imported on its own.** With **All chats** or **Contacts only**, connecting your account imports your 50 most recent conversations, most recent first, and so does reconnecting it or changing what gets imported (import, contact auto-creation, people matching). LinkedIn allows about 100 profile lookups a day per account: the import keeps part of them for new messages and, once its share is used, resumes the next day.
- **You can pick the conversations to import.** In **Import**, choose **Selected chats** and tick the conversations Twenty should bring in: only those are imported, new messages and history alike, whoever is in them. The list shows your 200 most recent conversations at most, and up to 200 can be selected.
- **Contacts only and group chats start from names.** There, a participant's LinkedIn profile is first looked up only when a Person has the same first and last name, so a contact saved under another name is not recognized until their LinkedIn URL is known. Once a contact is found and contact auto-creation applies, the other participants are looked up too, so they can be created.
- **A group conversation shows on every member.** Each message of a group is linked to all its members, so the conversation appears on the record of each of them. Members of groups imported earlier are linked the next time the history is imported.
- **Namesakes are not guessed.** When several People share a participant's name, nobody is linked: add the LinkedIn URL to the right Person and their messages link to it.
- **Settings are per connection.** Import, visibility, contact auto-creation and people matching live in **Settings → Apps preferences → LinkedIn → Sync** and apply to one of your connections: with several, pick the one to configure at the top of the page.

## Workflow triggers

Pick them under **Apps** when choosing a workflow trigger.

### LinkedIn Message Received

**LinkedIn Message Received** starts a workflow each time the LinkedIn account picked in the trigger's **Account** input receives a message. Pick it under **Apps** when choosing the trigger. Messages the member sent do not start it.

The steps read `{{trigger.properties.<name>}}`:

| Property | Value |
|---|---|
| `connectedAccountId` | Twenty connection ID of the account that received the message |
| `accountProfileUrl` | LinkedIn profile URL of the account that received the message |
| `accountProfileHandle` | LinkedIn handle of that account, such as `john-ternus` |
| `messageId` | The Message record |
| `messageThreadId` | The conversation the message belongs to |
| `senderPersonId` | The Person linked to the sender, left out when nobody matches |
| `senderProfileUrl` | LinkedIn profile URL of the sender |
| `senderHandle` | LinkedIn handle of the sender, such as `john-ternus` |
| `receivedAt` | When LinkedIn received the message |

A workflow cannot be activated without an account. A workflow activated before 1.8.0 without one starts no more runs: open its trigger, pick the account and activate it again. To narrow further, add conditions under the trigger's **Conditions**; messages that do not match start no run.

- **Only new messages start it.** Messages brought in by a history import start no run, however recent.
- **A message starts a workflow once.** When LinkedIn delivers the same new message again, it does not start the workflow a second time.
- **Runs act as the workflow's creator.** A LinkedIn workflow action in it can only send from the creator's own personal account.

### LinkedIn New Connection

**LinkedIn New Connection** starts a workflow each time the LinkedIn account picked in the trigger's **Account** input gets a new LinkedIn connection, whether it accepted an invitation or had its own accepted. LinkedIn sends no live notification for this: Unipile checks the account's connections periodically, so a run can start up to about 6 hours after the connection was made.

| Property | Value |
|---|---|
| `connectedAccountId`, `accountProfileUrl`, `accountProfileHandle` | The account, as in **LinkedIn Message Received** |
| `personId` | ID of the Person linked to the new connection, left out when nobody matches. Nobody is created |
| `profileUrl` | LinkedIn profile URL of the new connection |
| `handle` | LinkedIn handle of the new connection, such as `john-ternus` |
| `name`, `firstName`, `lastName` | Name of the new connection |
| `connectedAt` | When the connection was made, or when Unipile reported it if LinkedIn gives no date |

As with **LinkedIn Message Received**, a workflow cannot be activated without an account, conditions narrow it further, and runs act as the workflow's creator. A new connection starts a workflow once.

### LinkedIn Message Read

**LinkedIn Message Read** starts a workflow each time someone reads a message sent by the LinkedIn account picked in the trigger's **Account** input. Only messages imported into Twenty count: a conversation that is not imported starts no run. LinkedIn sends read receipts for Classic and Sales Navigator accounts, not Recruiter.

| Property | Value |
|---|---|
| `connectedAccountId`, `accountProfileUrl`, `accountProfileHandle` | The account that sent the message, as in **LinkedIn Message Received** |
| `messageId` | The Message record that was read |
| `messageThreadId` | The conversation the message belongs to |
| `readerPersonId` | ID of the Person linked to the reader, left out when nobody matches |
| `readerProfileUrl` | LinkedIn profile URL of the reader |
| `readerHandle` | LinkedIn handle of the reader, such as `john-ternus` |
| `readAt` | When the message was read |

As with **LinkedIn Message Received**, a workflow cannot be activated without an account, conditions narrow it further, and runs act as the workflow's creator. In a group conversation, each member who reads the message starts a run; each reader starts it once per message.

## Workflow actions

**Send LinkedIn Message** sends text, and optionally files from its **Attachments** input, to an existing conversation with a recipient profile. **Send LinkedIn Connection Request** sends an invitation with an optional note. **Follow LinkedIn Person** follows a profile, or sends a follow request to a private one (`status` is `followed`, `requested`, or `alreadyFollowing` when the account already follows them). **Follow LinkedIn Company** follows a company page from its URL or identifier, and succeeds with `status` `alreadyFollowing` when the account already follows it. **Visit LinkedIn Profile** views a profile, so the visit shows in that person's "Who viewed your profile". All have a **Send from** account picker listing the LinkedIn accounts of the member configuring the workflow step, with an **Add account** row that opens the app's preferences, alongside the recipient's LinkedIn profile URL or identifier (a company URL or identifier for **Follow LinkedIn Company**).

The input is a string with `format: 'connection'`, so the step saves the chosen Twenty connection ID in `connectedAccountId`. An unknown or inaccessible ID fails at execution; the action never falls back to another account. Opening an existing step preserves its selection.

Personal accounts can only be used by a workflow running as their owner. A workflow launched manually runs as the member who launched it; from Twenty 2.72.0, one started by a record, schedule, webhook or app event trigger runs as the member who created it. The actions therefore fail in a workflow created by someone else, in one whose creator was removed, and in a workflow shipped by an app. A run without a member can only use a workspace-shared account; the app currently declares personal connections. Entering an account ID does not grant permission to use it.

In **Send LinkedIn Message**, the recipient is a searchable dropdown too. It lists the people of the one-to-one conversations among the 100 most recent conversations of the account chosen in **Send from**, with their LinkedIn picture, and saves their profile URL. It stays empty until an account of the member configuring the step is chosen. The list is kept for five minutes per account, so a conversation started in the meantime shows up after that. For anyone else, map the field to a previous step that holds a LinkedIn profile URL or identifier. The connection request recipient stays a text input: its recipients are not contacts yet.

Message sending requires an existing LinkedIn conversation. Start the conversation on LinkedIn first. Attachments are limited to 25 MB each and 25 MB in total, like replies sent from Twenty. A failed action fails its workflow step with the error message, and profile lookups count against the account's existing daily limit. A recipient is looked up once: later sends and follows to the same profile reuse the result. **Visit LinkedIn Profile** and **Follow LinkedIn Company** look the profile or page up on every run, so each run uses one lookup.

### Prospecting actions

These actions use the same **Send from** account picker and rules as the ones above. A person is a LinkedIn profile URL or identifier, and a company a company page URL or identifier.

| Action | What it does | Output |
| --- | --- | --- |
| **Enrich Person from LinkedIn** | Reads a profile: name, headline, location, current job and company, network distance. Emails and phone numbers only come for first-degree connections who share them. | Profile fields |
| **Enrich Company from LinkedIn** | Reads a company page: description, website, industry, headcount, headquarters. | Company fields |
| **Unfollow LinkedIn Person** | Unfollows a profile, and succeeds when it is not followed. | `status`: `unfollowed` or `notFollowing` |
| **Remove LinkedIn Connection** | Removes a profile from the account's connections. | `removed` |
| **Withdraw LinkedIn Connection Request** | Withdraws the pending request the account sent to a profile, and succeeds when there is none. | `status`: `withdrawn` or `noPendingRequest` |
| **Send LinkedIn InMail** | Messages a profile outside the account's network. Uses the account's InMail credits, so it needs LinkedIn Premium. | `chatId` |
| **Search LinkedIn People** | Searches people by keywords, name, job title, company and network distance. | `people`, `count`, `totalCount` |
| **Search LinkedIn Companies** | Searches company pages by keywords. | `companies`, `count`, `totalCount` |
| **Save to Sales Navigator Lead List** | Saves a profile to a lead list picked from a dropdown of the account's lists. Needs Sales Navigator. | `saved` |
| **Save to Sales Navigator Account List** | Saves a company page to an account list picked from a dropdown of the account's lists. Needs Sales Navigator. | `saved` |

Enrich, withdraw and company actions look the profile or page up on every run. A search uses one lookup per page of about 10 results, up to 50 results. All of these count against the account's daily limit.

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

- **New messages do not arrive**: Unipile must have a webhook endpoint of its own for this app, pointing at `linkedin-webhook-resolver`; the WhatsApp app's endpoint answers `Not a WhatsApp event` to LinkedIn deliveries. Check the endpoint's deliveries in the Unipile dashboard, then watch `twenty app logs --name linkedin-handle-webhook-event`: an event that is not imported logs why.
- **The webhook answers `No workspace claims this account`**: the account's connection hook did not finish. Disconnect and reconnect LinkedIn.
- **Messages land on no Person**: the Person's **LinkedIn** field must hold the participant's public profile URL (`linkedin.com/in/<name>`).
- **Every reconnection adds an account in Unipile**: remove the stale ones from the Unipile dashboard; each is billed.
