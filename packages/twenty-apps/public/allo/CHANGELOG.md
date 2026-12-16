# Changelog

## 1.1.0

- File earlier calls on a person once their number is saved in Twenty, on a
  new person or added to an existing one, and show them on the person, their
  company and their opportunities. Call titles stay as they were.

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
