# Allo

Logs every [Allo](https://www.withallo.com) phone call in Twenty as a **Call**, filed on the people you talked to.

## What lands in Twenty

When an Allo call ends, Allo sends a `call.completed` webhook about 30 seconds after hang-up. The app then writes:

- **A Call** with its direction, status, start and end time. The title is "Call with" the other person's name, or their number when Allo has no name.
- **Two Call participants**, one per side. The other side is linked to the Person whose **Phones** field holds their number, calling code included. Your side is linked to the workspace member whose email matches the Allo user.
- **A Call target** on each matching Person, so the call shows on their record.

Calls you delete in Twenty stay deleted, even if Allo sends the call again.

## Setup

1. In Twenty, install the app.
2. In Allo, open **Settings → Webhooks** and add an endpoint:
   - **URL**: `https://<your-workspace-domain>/s/webhook/allo`
   - **Events**: `call.completed`
3. Copy the endpoint's signing secret (`whsec_...`).
4. In Twenty, open **Settings → Applications → Allo** and paste it into **Allo webhook secret**.

Until the secret is set, the webhook answers 503, and Allo retries for about a day.

## Not yet

- Recording, transcript and AI summary (planned on a Call recording linked to the call)
- Tags and later summary edits (`tag.added`, `tag.removed`, `summary.updated` are ignored)
- Registering the webhook for you from an Allo API key
- Importing calls made before the app was installed

## Development

```bash
yarn install
yarn test
yarn typecheck
yarn lint
```

Requires Twenty 2.72 or later, which adds the Call objects.
