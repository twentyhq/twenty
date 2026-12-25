# Changelog

## 1.10.6

- Declare record event triggers with `eventTriggerSettings` instead of the deprecated `databaseEventTriggerSettings`. The functions run on the same events as before.

## 1.10.5

- Read the installed Slack team and the last roster match outcome from a logic function. The settings page read them from the app's key-value store directly, and Twenty is restricting reads to logic functions (twentyhq/twenty#33862). The page now calls a `slack-connection-details` route that returns the same entries.
- Update to this version before upgrading Twenty to the release that includes twentyhq/twenty#33862. On that release, earlier versions show the Slack connection status as failed on the settings page. This version also works on earlier Twenty releases.
