# Allo

**Every Allo phone call, logged in Twenty.**

## What you get

- **Every finished call logged** as a Call, with its direction, status and timing
- **Both sides matched**: the other person by phone number, your teammate by email
- **New contacts added**: a caller with no number in Twenty is matched by name to a person without a phone, or added as a new person when you called them
- **Filed on the record**: each call shows on the person's record, their company and the opportunities they're the point of contact for
- **Recording, transcript and summary**: each recorded call gets a Call Recording with the audio, the transcript and Allo's AI summary
- **Summary edits and answer times**: a summary edited in Allo replaces the one in Twenty, and each Call shows when it was answered
- **No duplicates**: a call sent twice updates the same Call, and deleted calls and recordings stay deleted

## Connect Allo

1. In Allo, open **Settings → API** and create an API key with the **WEBHOOKS_READ_WRITE** and **CONVERSATIONS_READ** scopes (needs an Admin or Manager role in Allo). Allo shows the key only once.
2. In Twenty, open **Settings → Applications → Allo**, click **Add connection** and paste the key.

Self-hosted? Serve Twenty over HTTPS, then claim the Allo app and install it on its owner workspace: Allo sends every call to that workspace, which passes it on to yours.

## Settings

In **Settings → Applications → Allo → Variables**:

- **Match callers by name**: on by default
- **Create contacts**: from calls made (default), calls made and received, or never

Connected Allo before recordings came in? Reconnect with a key that has both scopes: Allo then also sends summary edits and answer times.

## Not yet

- Tags added in Allo after the call
- Recordings over 100 MB

## Development

```bash
yarn install
yarn test:unit
yarn typecheck
yarn lint
```

Requires Twenty 2.72 or later, which adds the Call objects.
