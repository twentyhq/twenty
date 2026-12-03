# Twenty for Outlook

An Outlook add-in that opens one task pane next to an email, whether you are reading it or writing it, with four tabs:

- **Assistant**: chat with the workspace's Twenty agent about the open email, with an approval card before any write, and switch between the chats started from this add-in. The list of those chats is kept on this device and cleared on sign-out; the chats themselves stay in Twenty, and chats started from Twenty's web app are not listed.
- **Contact**: the sender's (or, in a draft, the first recipient's) person and company records, as record pages you can navigate.
- **Inbox**: the person's Twenty Inbox, with its filters and unread count. Opening a conversation shows it in the Assistant, where you can reply and approve its proposals as in Twenty; conversations can be marked done or snoozed. Approving needs a server that accepts answers from OAuth clients on conversations no app started (twentyhq/twenty#32206). A proposal made by another app can only be answered from that app, so its buttons stay disabled here.
- **Search**: Twenty's search across the workspace, opening the same record pages.

In a draft, the agent reads what you have written so far, and an email it proposes can be inserted where your cursor is with **Insert into my draft**; an empty subject and missing recipients are filled in too. Writing to the draft is why the manifest asks for `ReadWriteItem`.

Passes 1 to 3 of the plan are done (sign-in, chat, record views), and compose mode works. Deployment remains; see [Next passes](#next-passes).

![The Twenty pane in Outlook on the web, asking for approval before creating a company](docs/outlook-pane.png)

## Spike results (27 Nov 2026)

### Framing headers: the full Twenty app cannot be the base of the Contact tab

Twenty serves its HTML documents with `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'` (`packages/twenty-server/src/engine/core-modules/frontend/frontend.service.ts`), and static `.html` files with `X-Frame-Options: DENY` / `frame-ancestors 'none'` (`frontend.module.ts`). This is the same code in Cloud and self-hosted, because the server serves the front.

A workspace admin can opt in through `workspace.allowedEmbeddingOrigins`, which replaces `X-Frame-Options` with a `frame-ancestors` allowlist. So framing is possible per workspace, but the other two blockers stand: the Outlook webview has its own cookie jar (the embedded app would be signed out) and the pane is 350 px wide.

**Decision:** the Contact tab is a native view built with twenty-ui, plus an "Open in Twenty" link. An iframe of the full record stays a phase 2 bonus for workspaces that add the add-in's origin to their allowed embedding origins.

### MCP with a user OAuth token: yes

- `POST {workspace}/mcp` (`packages/twenty-server/src/engine/api/mcp/controllers/mcp-core.controller.ts`) accepts `oauthClient` principals, as well as user sessions and API keys.
- The workspace publishes RFC 8414 metadata at `/.well-known/oauth-authorization-server` and RFC 9728 metadata at `/.well-known/oauth-protected-resource/mcp`.
- Public clients are supported: PKCE S256, `token_endpoint_auth_method: none`, and dynamic client registration at `/oauth/register` (authorization code and refresh token grants only). Redirect URIs must be HTTPS, or localhost.
- CORS: for requests without cookies the server answers `Access-Control-Allow-Origin: *`, so the task pane can call `/oauth/token`, `/mcp` and `/metadata` directly with a bearer token.

Checked live against a local Twenty from the add-in's origin: dynamic registration, consent, PKCE code exchange and refresh all return 200, and `tools/list` on `/mcp` with the resulting user token returns 477 tools.

### Callable agent chat endpoint: yes

The AI chat that powers Twenty's own UI is exposed on the `/metadata` GraphQL endpoint and accepts OAuth tokens that carry a user (`oauthClient: { withUser: true }`, `AI` permission flag):

- `createChatThread`, `sendChatMessage(threadId, text, messageId, browsingContext, ...)` mutations (`packages/twenty-server/src/engine/metadata-modules/ai/ai-chat/resolvers/agent-chat.resolver.ts`)
- `onAgentChatEvent` subscription for the streamed reply, over `graphql-sse` like twenty-front

With the add-in's OAuth token, `createChatThread` gets past authorization (the local workspace answered with a business error, `CHAT_UPGRADE_IN_PROGRESS`, not an auth error).

**Consequence for pass 2:** the add-in plugs into the workspace's agent and inherits its permissions, model and skills configuration. No add-in backend and no agent loop of our own. Threads started from Outlook also show up in Twenty's chat history.

### twenty-ui outside the monorepo: not needed, measured inside it

`twenty-ui` is published on npm (React 19 peer, ships `style.css` and theme CSS), and `twenty-companion` already consumes it as `workspace:*` from a Vite app with the same setup. Pass 1 build with Tabs, Input, MainButton, IconButton and Avatar:

| Asset                           | Raw    | Gzip   |
| ------------------------------- | ------ | ------ |
| JS (task pane)                  | 592 kB | 186 kB |
| JS (shared chunk)               | 179 kB | 46 kB  |
| CSS (full twenty-ui stylesheet) | 289 kB | 79 kB  |

About 310 kB gzipped, loaded once and cached by the webview. The full stylesheet is the obvious thing to trim later.

**Decision:** monorepo package (`packages/twenty-outlook-addin`), components rather than tokens only, following `twenty-companion`.

## Architecture

```text
Outlook task pane (this app, static HTTPS site)
  ├─ Office dialog → /auth-start.html → {workspace}/authorize → /auth-callback.html → messageParent
  ├─ POST {workspace}/oauth/register   once per workspace, client id cached (encrypted) in localStorage
  ├─ POST {workspace}/oauth/token      PKCE code exchange, then refresh with rotation
  ├─ POST {workspace}/metadata         workspace info, data model, chat threads and messages,
  │                                    Inbox unread count, mark read, done or snoozed
  ├─ SSE  {workspace}/metadata         onAgentChatEvent: streamed reply chunks and turn events
  └─ POST {workspace}/graphql          contact lookup, record pages, search, Inbox list,
                                       answerToolCall: approve or reject a proposed write
```

- One task pane, one manifest entry point. Both tabs share the session, and pass 2 and 3 will share the resolved contact and the conversation. Do not split them into two buttons: each entry point reloads the app.
- The session (tokens, issuer, client id) lives in the add-in origin's `localStorage`, encrypted with AES-GCM under a non-extractable key kept in IndexedDB (`src/utils/storage/`). Refresh tokens rotate, so concurrent refreshes are deduplicated (`src/utils/getFreshSession.ts`).
- Office dialogs must open on the add-in's domain, so `auth-start.html` rediscovers the workspace's authorization endpoint and redirects there.
- The chat is the workspace's own agent: same model, skills and permissions as the chat in Twenty, and threads show up in its history.
- The open email reaches the agent as an `<outlook_context>` block prepended to the first message about that email (`src/utils/email/buildOutlookContextBlock.ts`), and is stripped when the message is displayed. It also asks the agent to propose every write with `propose_tool_call`, which Twenty's chat pauses on until the person approves. A server-side `email` browsing context would be cleaner, but would only reach Cloud workspaces after a deploy.
- Contact and Search pages are built from the workspace's data model (`objects` on `/metadata`), so they show custom objects and fields too. Twenty's mobile pages could not be reused: they are part of the web app and need its state and router. Each tab keeps its own page history.
- Icons in `manifest.xml` point at app.twenty.com: Microsoft fetches them server side, so they cannot be served from localhost.

## Hosting

The pane is static files. From `packages/twenty-outlook-addin`, `ADDIN_URL` builds them together with a production manifest for that host:

```sh
ADDIN_URL=https://outlook.example.com yarn build   # dist/, including dist/manifest.xml
yarn office-addin-manifest validate dist/manifest.xml
```

Serve `dist` at the root of that HTTPS origin, without `X-Frame-Options` or a `frame-ancestors` rule that blocks Outlook: Outlook on the web loads the pane in an iframe. The production manifest keeps a fixed id of its own (`PRODUCTION_MANIFEST_ID`), so it can be installed next to the dev one, and every host shares it. Increase `<Version>` in `manifest.xml` whenever the manifest changes. Sign-in needs no server setup: the pane registers its own callback URL with each workspace.

## Installing once deployed

Deployment means hosting the built pane at a stable HTTPS URL owned by Twenty (see [Hosting](#hosting)) and publishing the manifest built for it. One manifest serves every workspace, Cloud or self-hosted, since the workspace URL is entered at sign-in. Users then get the add-in one of three ways:

- **Microsoft Marketplace**, once listed: in Outlook, **Apps** (or **Get add-ins**) → search "Twenty" → **Add**.
- **Pushed by an admin**: in the Microsoft 365 admin center, **Settings → Integrated apps**, deploy Twenty from the Marketplace or upload the manifest, and pick the users or groups. It shows up in their Outlook on its own, which can take up to a day.
- **Manual install**: download the manifest and add it at https://aka.ms/olksideload → **My add-ins → Add a custom add-in → Add from file**. Organizations can turn this off.

An add-in installed on a mailbox follows it to every Outlook client signed in to it. First use:

1. Open an email, then **Apps → Twenty**. Pin the pane to keep it open from email to email.
2. Enter the workspace URL, such as `acme.twenty.com` or a self-hosted address. Self-hosted servers must be on HTTPS: the pane cannot call an `http://` server from an HTTPS page.
3. Sign in to Twenty in the popup and allow access. The session stays in the pane until the user signs out or the refresh token is revoked.

## Development

Use Node 26 and the repository's Yarn version. Install from the repository root.

```sh
yarn install
yarn nx build twenty-ui
cd packages/twenty-outlook-addin
yarn certs:install   # once: trusted HTTPS certificate for localhost
yarn dev             # https://localhost:3030
```

Sideload `manifest.xml` at https://aka.ms/olksideload → **My add-ins → Add a custom add-in → Add from file**, and upload it again whenever it changes. Open an email or a draft, then **Apps → Twenty**. The pane loads from your machine, so it only works while `yarn dev` runs there; it can still sign in to any workspace, Cloud included.

To sign in against a local Twenty, enter `http://localhost:3000` (the `http://` is required, a bare host defaults to HTTPS).

```sh
yarn test
yarn typecheck
yarn lint:unlocalized-strings
```

## Next passes

1. ~~Shell and authentication~~
2. ~~Agent chat: `sendChatMessage` + `onAgentChatEvent`, four skill chips, confirmation before writes, tool call display~~
3. ~~Record view: resolve by email then domain, native Person and Company views, duplicate picker, empty and error states~~ (shipped as the Contact tab, plus a Search tab)
4. ~~Compose mode: draft writing, recipient tracking~~; rollout remains: Mac and other clients, admin deployment package

Deferred on purpose: silent SSO through NAA, event-based activation, full-record iframe, mobile layout, Marketplace submission, writes on custom objects.
