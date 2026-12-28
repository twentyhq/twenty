# Allo

**Every Allo phone call, logged in Twenty.**

## What you get

- **Every finished call logged** on the person, their company and their
  opportunities
- **Recording, transcript and Allo's AI summary** on each recorded call
- **New contacts created from your calls**, for the calls you choose in settings
- **Your people and companies in Allo**, once you turn on **Contact sync to
  Allo** in settings, so it shows who is calling

## Connect Allo

1. In Allo, open **Settings → API** and create a key with the
   **WEBHOOKS_READ_WRITE**, **CONVERSATIONS_READ**, **CRM_READ** and
   **CRM_WRITE** scopes. You need an Admin or Manager role. Copy the key: Allo
   shows it only once.
2. In Twenty, open **Settings → Apps → Allo**, click **Add connection** and
   paste the key.

## Billing

**Free to run**: no per-seat or per-call charge.

## Heads up

- **Contact sync to Allo overwrites Allo contacts** with the same phone number.
  It is off by default.
- **Turning it on updates your people and companies**, which runs any workflow
  that starts on those updates.
- **Turn off Allo's own Twenty integration**, or every call is logged twice.

Sync rules, limits and self-hosting are covered in the
[setup guide](https://github.com/twentyhq/twenty/blob/main/packages/twenty-apps/public/allo/SETUP.md).
