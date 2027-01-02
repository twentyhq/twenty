# Set up Aircall

The [README](./README.md) covers how to connect Aircall. This guide covers what
syncs, the limits and self-hosting.

## Calls

- Each call is saved about 30 seconds after it ends, with its direction, status,
  start, end and answer time.
- The caller is matched by phone number, including the calling code, and your
  teammate by email. The call shows on the person, their company and the
  opportunities they're the point of contact for.
- By default, only people you call are added as contacts, with the name Aircall
  has for them. You can include incoming calls, or turn this off, with **Contact
  auto-creation** in the app's **Sync** tab. A hidden number never adds anyone,
  and a person the Aircall app created and you delete is not added again.
- When you save a person's number, their earlier calls are linked to them. A
  call that was named after the number is then named after the person; other
  titles stay as they are.
- Aircall sends the transcript and summary after the call, if your plan includes
  them.
- Recordings over 1 GB come without audio.
- A Call or recording you delete in Twenty is not brought back when Aircall
  sends the call again.

## Caller card

When a call starts, incoming or outgoing, Aircall shows a card for it during the
call:

- The person is matched by phone number, as for saved calls. The card shows
  their name, company, deal and the deal's stage, and leaves out what is empty.
- The deal is the most recently updated opportunity they're the point of contact
  for, leaving out the ones in the **Customer** stage.
- A number nobody has shows **Not found in Twenty**. A hidden number gets no
  card.
- Aircall sets the card's look and cuts off long texts.

## Past calls

The last 30 days are imported when a connection is added, newest first, at about
10 calls a minute. They come with their audio, and with their transcript and
summary if your plan includes them. Nobody is added as a contact for them.
Aircall lists at most 10,000 calls, so a busier account gets its newest 10,000.

Reconnecting imports the last 30 days again. It adds what was missed in the
meantime and does not overwrite what is already in Twenty.

## Connection

- Twenty adds a webhook named **Twenty** to your Aircall account. Don't change
  it: Aircall uses it to send calls. It is deleted when you disconnect or
  uninstall the app.
- The connection shows an error to admins when Aircall stops sending calls or
  rejects the key. Reconnect to restore it.
- Calls already in Twenty stay there after you disconnect. Delete them in Twenty
  if you no longer want them.

## Self-hosting

Serve Twenty over HTTPS, then claim the Aircall app and install it on its owner
workspace: Aircall's webhook reaches that workspace, which forwards each call to
yours.
