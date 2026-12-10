# Allo

**Every Allo phone call, logged in Twenty.**

Calls do not arrive yet: the app does not register its webhook in Allo yet.

## What you get

- **Every finished call logged** as a Call, with its direction, status and timing
- **Filed on the people you talked to**, so it shows on their record
- **Both sides matched**: the other person by phone number, your teammate by email
- **No duplicates**: a call sent twice updates the same Call, and deleted calls stay deleted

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
