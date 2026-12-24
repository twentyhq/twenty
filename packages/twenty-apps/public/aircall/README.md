# Aircall

Logs [Aircall](https://aircall.io) phone calls in Twenty as **Calls**.

Each finished call is saved about 30 seconds after it ends, with its direction,
status, times and participants. The app links the person who has the caller's
number, including its calling code, and the workspace member who has the same
email as the Aircall user. The call also appears on the person's company and on
the opportunities they are the point of contact of. The app does not create
people.

When you save a number on a person later, their earlier Aircall calls are linked
the same way. A call that only shows the number in its title is then named after
the person; other titles stay as they are.

When Aircall has a recording or voicemail of the call, the app also adds a
**Call Recording** to that call and copies the audio there. If your Aircall
plan includes AI transcriptions and summaries, they are added there too.

Connecting also imports the calls of the last 30 days with their audio, newest
first, about 10 calls a minute. Aircall lists at most 10,000 of them.
Reconnecting does this again: it adds calls missed in the meantime and does not
overwrite the ones already in Twenty. Transcripts and summaries of past calls
are not imported.

## Connect Aircall

You need to be an Aircall admin.

1. In Aircall, open **Integrations → API keys** and click **Generate API key**.
   Copy the **API ID** and the **API token**: Aircall shows the token only once.
2. In Twenty, open **Settings → Apps → Aircall** and click **Add connection**.
3. Paste both in the **API key** field, joined by a colon: `API_ID:API_TOKEN`.

Twenty then adds a webhook named **Twenty** to your Aircall account, and deletes
it when you disconnect or uninstall the app. If Aircall turns the webhook off,
the app's settings say so: reconnect with the same key to restore it.

## Development

```bash
yarn install
yarn lint
yarn typecheck
yarn test:unit
```

`yarn test` installs and then uninstalls the app, so set `TWENTY_API_URL` and
`TWENTY_API_KEY` to a disposable workspace. It needs the
[Twenty CLI](https://www.npmjs.com/package/twenty) installed globally, or
`TWENTY_CLI` set to its path.
