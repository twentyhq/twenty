# Allo

**Every Allo phone call, logged in Twenty.**

## What you get

- **Every finished call logged as a Call**, with its direction, status, start,
  end and answer time
- **Filed on the right people**: the caller matched by phone number, your
  teammate by email, and the call shown on the person, their company and the
  opportunities they're the point of contact for
- **New callers added as contacts** when no one in Twenty has their number
- **Earlier calls filed** on a person as soon as you save their number
- **The last 30 days of calls imported** when you connect, with their
  transcripts and summaries
- **Recording, transcript and Allo's AI summary** on each recorded call, kept
  up to date when the summary is edited in Allo
- **A connection check** that warns admins when Allo stops sending calls

## Connect Allo

1. In Allo, open **Settings → API** and create a key with the
   **WEBHOOKS_READ_WRITE** and **CONVERSATIONS_READ** scopes (needs an Admin or
   Manager role). Allo shows the key only once.
2. In Twenty, open **Settings → Apps → Allo**, click **Add connection** in the
   **Overview** tab and paste the key.

## Billing

**Free to run**: no per-seat or per-call charge.

## Heads up

- **The last 30 days only, up to 2,000 calls,** imported once when a
  connection is added. Past calls come without their audio, and are filed only
  on people already in Twenty: nobody is added for them.
- **You choose who gets added.** By default only people you call are added as
  contacts, and a caller with no number on file is first matched by name to the
  one person with that name and no phone. Change both in the **Variables** tab.
- **No audio over 500 MB.** Longer recordings keep their transcript and summary.
- **Allo tags aren't synced.**
- **Deleted calls stay deleted.** A Call or recording you delete in Twenty is
  not brought back when Allo sends the call again.

**Self-hosting?** Serve Twenty over HTTPS, then claim the Allo app and install
it on its owner workspace: Allo's webhook reaches that workspace, which
forwards each call to yours.
