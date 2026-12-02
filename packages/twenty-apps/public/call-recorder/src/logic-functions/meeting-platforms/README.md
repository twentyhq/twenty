# Meeting platforms

The call recorder uses these rules to decide whether a calendar event has a
meeting a Recall bot can join, and whether two calendar events are the same
meeting. Each platform has one file here.

- `joinUrlPattern`: the links a Recall bot can join
  ([Recall's supported platforms](https://docs.recall.ai/docs/meeting-platforms)).
  An event without a matching link gets no bot.
- `identifyMeeting` (optional): the meeting's identity, for platforms where one
  meeting has several spellings of its link, such as Zoom subdomains or the
  Webex `MTID` query parameter. It receives the link as parsed by
  `parseConferenceLinkUrl`: lowercased, split into host and path and query
  string, without its protocol, `www.`, fragment and trailing slash. It also
  receives the event's description: a Teams short link (`/meet/<id>`) shares
  nothing with the meeting's long link, so Teams reads the thread id from the
  long link in the invitation text. Without it, the identity is that host and
  path.

`MEETING_PLATFORMS` is ordered by precedence: when a location or description
links to several platforms, the first platform in the list wins, so a pasted
Zoom invitation beats an auto-added Meet link.

## How a calendar event becomes a meeting

1. `resolveConferenceLinkUrl`: the event's conference link, else the link of
   the highest-precedence platform found in its location, else in its
   description.
2. `normalizeConferenceLinkUrl`: the meeting identity of that link.
3. `computeRealMeetingKey`: the identity plus the start time. Events without a
   link fall back to their iCal UID plus start time, then to their own id.

Calendar events with the same key share one call recording and one bot.

`computeLegacyRealMeetingKey` reproduces the keys used before meeting
identities existed, so recordings booked under them are found again. It must
not change when the rules here do.
