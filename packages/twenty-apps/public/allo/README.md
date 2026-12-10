# Allo

**Every Allo phone call, logged in Twenty.**

Calls do not arrive yet: the app does not register its webhook in Allo yet.

## What you get

- **A Call for every finished Allo call**, with its direction, status, start and end time
- **Titled after the person you talked to**, or their number when Allo has no name
- **No duplicates**: a call Allo sends twice updates the same Call
- **Deleted calls stay deleted** while they are in Twenty's trash

## Not yet

- Registering the webhook in Allo
- Linking calls to the people you talked to
- Recordings, transcripts and AI summaries
- Tags and summary edits made in Allo after the call

## Development

```bash
yarn install
yarn test:unit
yarn typecheck
yarn lint
```

Requires Twenty 2.72 or later, which adds the Call objects.
