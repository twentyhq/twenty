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
- **Your people saved as Allo contacts**, with their name, job title, phones,
  emails and company, so Allo shows who is calling, kept up to date when you
  edit them in Twenty
- **The last 30 days of calls imported** when you connect, with their
  transcripts and summaries
- **Recording, transcript and Allo's AI summary** on each recorded call, kept
  up to date when the summary is edited in Allo
- **A connection check** that warns admins when Allo stops sending calls

## Connect Allo

1. In Allo, open **Settings → API** and create a key with the
   **WEBHOOKS_READ_WRITE**, **CONVERSATIONS_READ**, **CRM_READ** and
   **CRM_WRITE** scopes (needs an Admin or Manager role). Allo shows the key
   only once.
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
- **Twenty decides the contact.** Saving a person in Twenty replaces the name,
  phones and emails of their Allo contact, including one first saved in Allo.
  A number saved without its country code isn't sent, and a person deleted in
  Twenty keeps their Allo contact. People already in Twenty are sent when you
  connect. That first sync, and an edit of more than 50 people or companies at
  once, reach Allo at about 50 records every 20 seconds. Each contact gets a
  **Twenty** field with the link to the person in Twenty, added back the next
  time that person is sent if you delete it in Allo. Allo accounts still on
  Allo's older contact model don't get the field.
- **One Allo team per workspace.** Every connection must use a key of the same
  Allo team: a key of another team is refused until its connection is removed.
- **Saving a contact updates the person.** People and companies keep the id of
  their Allo contact or company in a read-only field, so the first sync updates
  every person and company it sends. Each one shows that update in its
  timeline, and workflows that run on any person or company update run for
  each of them.
- **Companies follow their people.** A company is saved in Allo, or matched to
  the Allo company with the same name, when its first person is sent. Edits
  to its name or website in Twenty are sent after that. Clearing the website
  in Twenty leaves the one in Allo.
- **Leave Allo's own Twenty integration off.** With both on, every call is
  logged twice.
- **Allo tags aren't synced.**
- **Deleted calls stay deleted.** A Call or recording you delete in Twenty is
  not brought back when Allo sends the call again.

**Self-hosting?** Serve Twenty over HTTPS, then claim the Allo app and install
it on its owner workspace: Allo's webhook reaches that workspace, which
forwards each call to yours.
