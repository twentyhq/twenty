# Call Recorder

**Record, transcribe, and save every meeting — right inside your CRM.**

## What you get

- **Recordings on every meeting**
- **A Call Recording tab**
- **A per-meeting on/off switch**
- **Customizable in-meeting recording notices**
- **AI meeting summaries**
- **Call participants and recordings on record pages**
- **Built for AI & automation**

## Billing

Metered in Twenty credits based on the bot's actual recording time, prorated by
duration — **$1.00 per recording-hour** (1 credit). No recording — opted out,
canceled, or no-show — means no charge.

When the workspace cannot spend credits, each meeting is skipped shortly before
its bot would join: the bot is canceled, or never created, and the recording is
marked `NOT_RECORDED` with the reason. Later meetings are recorded again once
credits are available; the skipped meeting itself is not retried. A call that
is already being recorded is never cut short for credits.

AI summaries use workspace AI credits, billed on the model's token usage — the
cost scales with how much was said in the meeting, typically **$0.02–$0.06 per
meeting** on default models. Set the `CALL_RECORDER_SUMMARY_ENABLED` app
variable to `false` to turn summaries off. Planning follow-up actions, when
turned on, also uses AI credits, once per recording.

## The Recording Bot field

Each calendar event has a **Recording Bot** field. It starts blank and the app
sets it to Auto when it schedules the recorder for that meeting, which happens
once the meeting is less than a day away. Set it to On to record a meeting, or
to Off to skip it. Past meetings the recorder never joined simply stay blank.

## Choosing which of your meetings are recorded

Each member chooses which of their meetings are recorded under **Settings →
Apps preferences → Call Recorder**: all of them (the default), only internal
ones, only external ones, or none.

## Recording message in the inbox

When Inbox is turned on, each member gets a one-time message in their inbox
when a recording of theirs has its summary, with a link to it. Members who turn
on **Recaps in my inbox** get a recap after each of their recorded calls
instead: a card for the meeting, with its title and attendees as they are
allowed to see them, then the action items and the follow-up actions planned
for them, such as an email to an attendee. Each action runs only once they
approve it, with their own access and email account, and they can edit or
discard it first. An agent plans these once per recording from the transcript
and the notes, and the app keeps only the actions it can check. When none are
planned, a recap with action items proposes them from the summary instead: a
task per action item, assigned to the member, and a follow-up email to the
attendees outside the workspace. Planning with the agent starts off: turn on
**Follow-up actions** in the app settings, which needs **AI summaries** on.

Messages are sent by the app, whoever generated the summary, so a member
without access to AI who clicks **Generate summary** does not hold them up.

Nothing is sent for a meeting that ended more than a day before its summary
was ready, for example when a summary is generated for an old recording.

Each recap is linked to the people, companies and opportunities of its
meeting, so it can be found from those records. A recap quotes the summary
and its action items to the members who have the meeting on a calendar they
connected, even when their role cannot open call recordings.

## Calls on record pages

The app provides two record page widgets. Both read the meeting the recording
belongs to, so nothing is copied onto the recording.

- **Call participants** is added to the Home tab of call recording pages. It
  shows the meeting's attendees.
  People in your CRM open their record when clicked; workspace members are
  shown by name. Attendees that match no one are shown by name, or by email
  when the invite has no name.
- **Call recordings** lists the 20 most recent recordings of meetings linked
  to a person, company or opportunity. To show it, edit that record page's
  layout and add the widget from the layout editor.

## Pausing the recorder

The **Record my calendar meetings** toggle in the app settings is on
by default. Turn it off to stop scheduling bots for upcoming meetings and cancel
every recording that is already scheduled; an Auto on those meetings goes back
to blank, and an On or Off you set yourself is left alone. Turn it back on and
the app sweeps upcoming meetings to schedule bots again.

## Supported meeting platforms

The recording bot can only join meetings on these platforms:

- Google Meet
- Zoom
- Microsoft Teams
- Webex
- GoTo Meeting

Events whose conference link points to any other platform (e.g. ro.am, Daily,
Whereby) or that only have a dial-in number are **ignored** — no bot is
scheduled, since it can't join the call.

Recording notices are supported in Zoom, Google Meet, and Microsoft Teams.
Workspace admins can turn them off or customize their text in the Call Recorder
app settings. Webex and GoTo Meeting do not support bot chat messages.

## Heads up

- **Needs a synced calendar + video link** — ad-hoc calls that were never on
  your Google, Outlook, or CalDAV calendar aren't recorded.
- **Your copy is yours** — Twenty stores its own video, audio, and transcript,
  so they stay available after the source media expires.
