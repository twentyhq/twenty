# Allo

**Every Allo phone call, logged in Twenty.**

Calls do not arrive yet: the app does not register its webhook in Allo yet.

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

Twenty checks the key and names the connection after your Allo team. Connecting only checks the key for now.

## Not yet

- Registering the webhook in Allo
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
