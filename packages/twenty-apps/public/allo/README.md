# Allo

**Every Allo phone call, logged in Twenty.**

## What you get

- **A Call for every finished Allo call**, with its direction, status, start and end time
- **Titled after the person you talked to**, or their number when Allo has no name
- **Filed on the people you talked to**, so the call shows on their record, and never filed again on someone you unlinked
- **Both sides of the call**: the other side is matched to the Person whose phone number it is, your side to the teammate who took the call
- **No duplicates**: a call Allo sends twice updates the same Call
- **Deleted calls stay deleted** while they are in Twenty's trash

## Connect Allo

1. In Allo, open **Settings → API** and create an API key with the **WEBHOOKS_READ_WRITE** scope (needs an Admin or Manager role in Allo). Allo shows the key only once.
2. In Twenty, open **Settings → Applications → Allo**, click **Add connection** and paste the key.

Twenty checks the key, names the connection after your Allo team and sets up Allo to send it every finished call. There is nothing to copy back. Allo only sends to HTTPS, so Twenty must be served over HTTPS. On a self-hosted server with several workspaces, give the app a public domain or set `PUBLIC_DOMAIN_URL`, otherwise Allo's calls reach no workspace.

If Allo stops sending calls, the connection says so in Twenty. **Reconnect** there to fix it. Removing the connection or uninstalling the app deletes its webhook in Allo when Allo is reachable and still accepts the key. Otherwise the webhook is left behind, and Allo disables it after 5 days of failed deliveries.

## Not yet

- Recordings, transcripts and AI summaries
- Tags and summary edits made in Allo after the call

## Development

```bash
yarn install
yarn test:unit
yarn typecheck
yarn lint
```

Requires Twenty 2.72 or later, which adds the Call objects.
