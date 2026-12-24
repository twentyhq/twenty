# Aircall

**Every Aircall phone call, logged in Twenty.**

## What you get

- **Every finished call logged** on the person, their company and their
  opportunities
- **Recording or voicemail** on each call that has one, plus the **transcript
  and AI summary** if your Aircall plan includes them
- **Your last 30 days of calls imported** when you connect
- **New people added** from the numbers your team calls
- **Callers matched by name** when a person has no number yet
- **Earlier calls linked** to a person once you save their number

## Connect Aircall

You need to be an Aircall admin.

1. In Aircall, open **Integrations → API keys** and click **Generate API key**.
   Copy the **API ID** and the **API token**: Aircall shows the token only once.
2. In Twenty, open **Settings → Apps → Aircall** and click **Add connection**.
3. Paste both in the **API key** field, joined by a colon: `API_ID:API_TOKEN`.

## Billing

**Free to run**: no per-seat or per-call charge. You need your own Aircall
account.

## Heads up

- **Calls are shared with your workspace.** Every member with access to Calls
  and Call Recordings can see them, with their audio and transcripts.
- **Unknown numbers your team calls become people.** To include incoming calls,
  or to add nobody, change **Contact auto-creation** in the app's **Sync** tab.
- **A caller's number can be saved on a person you already have.** It happens when
  they are the only one with the caller's first and last name and no phone. To
  match by number only, change **People matching** in the **Sync** tab.
- **Data only comes in.** The app copies calls from Aircall and sends none of
  your Twenty records there. Deleting a call in Aircall keeps the copy in
  Twenty.

Sync rules, limits and self-hosting are covered in the
[setup guide](https://github.com/twentyhq/twenty/blob/main/packages/twenty-apps/public/aircall/SETUP.md).
