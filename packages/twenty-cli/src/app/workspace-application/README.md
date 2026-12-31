# Workspace application

A project using `defineWorkspaceApplication` describes the custom application of
whichever workspace it targets, so its source holds no application identifier.
Identifiers of system fields and views derive from that identifier, so the CLI
must know it before it evaluates any project file.

- `is-workspace-application-project.ts` recognises the project by parsing its
  source, without running it.
- `fetch-workspace-application-or-throw.ts` reads the identifier and the feature
  flag from the target workspace.
- `runAppWorker` passes the identifier to the worker in
  `TWENTY_WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER`, where the SDK reads it.
  The variable is always removed from the inherited environment first.
- Commands without a target use a placeholder identifier. Never write an
  identifier derived from it to a file: write the SDK call instead.
- `confirm-workspace-application-target.ts` asks before writing to another
  workspace than the last recorded pull or apply. With `defineApplication`, the
  identifier in the source already prevents that mistake.
