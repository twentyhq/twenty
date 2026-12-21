# Changelog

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
- Save each person with a phone number as an Allo contact when they are added
  or edited in Twenty, taking over the Allo contact that already has their
  number. A number shared by several people gets one contact per person. The
  people already in Twenty are saved when a connection is added. Each contact
  is filed on its company in Allo, saved or matched by name the first time,
  and later edits to the company's name or website are sent to Allo
  (a website cleared in Twenty stays in Allo). Each contact gets a Twenty
  field with the link to the person in Twenty, except on Allo accounts still
  on Allo's older contact model.
  The Allo key needs the CRM_READ and CRM_WRITE scopes for this.
- When a connection is removed, delete its webhook secret, and in the
  background which Allo contact or company each person and company in Twenty
  was saved as. Contacts stay in Allo.
