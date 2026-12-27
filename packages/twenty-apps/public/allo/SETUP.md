# Set up Allo

The [README](./README.md) covers how to connect Allo. This guide covers what
syncs, the limits and self-hosting.

## Calls

- Each call keeps its direction, status, start, end and answer time.
- The caller is matched by phone number and your teammate by email. The call
  shows on the person, their company and the opportunities they're the point of
  contact for.
- By default, only people you call are added as contacts, and a caller with no
  number on file is first matched by name to the one person with that name and
  no phone, who gets the number. You can change both in the app's settings.
- When you save a person's number, their earlier calls are filed on them.
- Summaries edited in Allo are updated in Twenty.
- Recordings over 500 MB come without audio, but keep their transcript and
  summary.
- A Call or recording you delete in Twenty is not brought back when Allo sends
  the call again.
- Allo tags aren't synced.

## Past calls

The last 30 days, up to 2,000 calls, are imported once when a connection is
added. They come with their transcript and summary but no audio or answer time,
and are filed only on people already in Twenty: nobody is added for them.

## Contacts and companies

Nothing is sent to Allo until you turn on **Contact sync to Allo** in the app's
settings. It is off by default.

- Turning it on sends every person with a name and a phone number, with their
  job title, phones, emails and company. After that, people are sent each time
  you add or edit them. A number saved without its country code isn't sent.
- Turning it off stops sending. Contacts already in Allo stay there. Turning it
  on again, or connecting Allo while it is on, sends everyone again.
- An Allo contact that already has the number is overwritten, even one first
  saved in Allo. If several people in Twenty share a number, each gets their own
  Allo contact.
- A company is saved in Allo, or matched to the Allo company with the same name,
  when its first person is sent. Later edits to its name or website are sent
  too, but clearing the website in Twenty leaves the one in Allo.
- A person deleted in Twenty keeps their Allo contact.
- Sending everyone, and an edit of more than 50 people or companies at once,
  reach Allo at about 50 records every 90 seconds.
- Each contact gets a **Twenty** field with the link to the person in Twenty. If
  you delete it in Allo, it is added back the next time that person is sent.
  Allo accounts still on Allo's older contact model don't get the field.
- People and companies keep the id of their Allo contact or company in a
  read-only field. Saving it shows as an update in the record's timeline.

## Connection

- A key of another Allo team is refused until the first team's connection is
  removed.
- The connection shows a warning to admins when Allo stops sending calls.

## Self-hosting

Serve Twenty over HTTPS, then claim the Allo app and install it on its owner
workspace: Allo's webhook reaches that workspace, which forwards each call to
yours.
