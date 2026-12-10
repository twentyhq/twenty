# Allo

Logs every [Allo](https://www.withallo.com) phone call in Twenty as a **Call**, filed on the people you talked to.

Allo does not send calls to Twenty yet, because nothing registers the app's webhook in Allo.

## What lands in Twenty

When an Allo call ends, Allo sends a `call.completed` webhook about 30 seconds after hang-up. The app then writes:

- **A Call** with its direction, status, start and end time. The title is "Call with" the other person's name, or their number when Allo has no name.
- **Two Call participants**, one per side. The other side is linked to the Person whose **Phones** field holds their number, calling code included. Your side is linked to the workspace member whose email matches the Allo user.
- **A Call target** on each matching Person, so the call shows on their record.

Calls you delete in Twenty stay deleted, even if Allo sends the call again.

## Setup

1. In Allo, open **Settings → API** and create an API key with the **WEBHOOKS_READ_WRITE** scope (this takes an Admin or Manager role in Allo). Allo shows the key only once, so copy it now.
2. In Twenty, install the app.
3. Open **Settings → Applications → Allo**, click **Add connection** and paste the key.

Twenty checks the key with Allo and names the connection after your Allo team. Connecting only checks the key for now.

Calls are saved in the background, normally within seconds of Allo's delivery. A call Twenty cannot save is retried for about a day, then dropped with an entry in the function logs. A call that comes up while the workspace is suspended or out of credits is not saved.

## Not yet

- Recording, transcript and AI summary (planned on a Call recording linked to the call)
- Tags and later summary edits (`tag.added`, `tag.removed`, `summary.updated` are ignored)
- Importing calls made before the connection was added

## Development

```bash
yarn install
yarn test
yarn typecheck
yarn lint
```

Requires Twenty 2.72 or later, which adds the Call objects.
