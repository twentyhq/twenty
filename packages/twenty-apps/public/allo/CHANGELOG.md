# Changelog

## 1.0.4

- Declare record event triggers with `eventTriggerSettings` instead of the deprecated `databaseEventTriggerSettings`. The functions run on the same events as before.

## 1.0.3

- Start batches of people and companies sent to Allo 90 seconds apart instead of
  20, so that they rarely overlap and a large sync finishes sooner.

## 1.0.2

- Remove the lines about Contact sync to Allo that 1.0.1 added to App logs.

## 1.0.1

- Show in App logs when Contact sync to Allo is turned on or off, how many
  people and company updates were sent, who was skipped, and why a batch is
  tried again.

## 1.0.0

- Connect Allo with an API key; the signed webhook is registered automatically.
- Log every finished Allo call as a Call, with its direction, status, start,
  end and answer time.
- Title each call, and name the caller in its transcript, after the matched
  person, or the name or number Allo sent.
- File each call on the person matched by phone number, or by name when no one
  has the number, and on your teammate matched by email. Callers with no match
  can be added as new people.
- Show each call on the person's record, their company and the opportunities
  they are the point of contact for.
- Save the recording audio, the transcript and Allo's AI summary to a Call
  Recording, and keep the summary in step with edits made in Allo.
- Warn admins from the connection check when Allo stops sending calls, rejects
  the key, or cannot send answer times and summary edits.
- Update the same Call when Allo sends a call twice, and keep deleted calls and
  recordings deleted.
- File earlier calls on a person once their number is saved in Twenty, on a
  new person or added to an existing one, and show them on the person, their
  company and their opportunities. Call titles stay as they were.
- Import the last 30 days of Allo calls, up to 2,000, when a connection is
  added, with their transcripts and summaries but no audio. They are filed on
  people already in Twenty, and nobody is added for them. Calls Twenty already
  logged are left as they are.
- Turn on Contact sync to Allo in the app's Sync tab to save each person with a
  phone number as an Allo contact, taking over the Allo contact that already
  has their number. It is off by default. Turning it on sends the people
  already in Twenty, then each person added or edited. Turning it off stops
  sending and leaves the contacts in Allo. Turning it on again, or connecting
  Allo while it is on, sends everyone again. A number shared by several people
  gets one contact per person. Each contact is filed on its company in Allo,
  saved or matched by name the first time, and later edits to the company's
  name or website are sent to Allo (a website cleared in Twenty stays in Allo).
  Each contact gets a Twenty field with the link to the person in Twenty,
  except on Allo accounts still on Allo's older contact model. People and
  companies keep the id of their Allo contact or company in a read-only Allo
  field, so a workspace connects to one Allo team.
  The Allo key needs the CRM_READ and CRM_WRITE scopes for this.
