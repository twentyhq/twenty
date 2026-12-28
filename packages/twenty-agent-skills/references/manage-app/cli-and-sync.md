# CLI And Sync

Use this reference for Twenty app CLI command behavior, remotes, authentication, sync, validation commands, build, deploy, logs, function execution, and CI/CD troubleshooting.

Use `../develop-app/app-structure.md` only for app file layout and post-entity-edit validation checklists.

## App Checks

Before running operational commands, confirm the current directory is a Twenty app and inspect the active scripts and remotes:

```bash
test -f package.json
test -f src/application-config.ts
sed -n '1,220p' package.json
twenty remote list
```

Treat deploys, uninstalls, production remote changes, and production syncs as externally visible actions. Ask for explicit confirmation before running them when the target is production or user data could be affected.

## Validation Commands

Use these commands to validate an app after changes:

```bash
twenty app typecheck
yarn lint
```

If the app is already installed on the active remote, preview and then apply
the metadata changes:

```bash
twenty app plan
twenty app apply
```

`twenty app typecheck` checks generated app types and TypeScript compatibility. `yarn lint` checks local lint rules. `twenty app plan` previews metadata changes, and `twenty app apply` performs a bounded build/sync against the active remote.

`twenty app plan` is read-only and requires the app to already be installed
on the active remote. For a first sync, run `twenty app apply --create`; it registers
and installs the app. `twenty app init` only writes the source files, so
installation and authentication are explicit steps.

If a validation command fails because of entity definitions, switch to `develop-app` for the fix. If it fails because of remotes, authentication, build tooling, sync, logs, deploys, or CI/CD, stay in `manage-app`.

## Remotes

A remote is a Twenty server that the app can sync or deploy to. Use `twenty remote list` to check existing remotes.

For [browser sign-in](../concepts/how-apps-work.md#browser-sign-in), run `twenty auth login` in an interactive terminal (TTY) and wait for login to succeed before syncing.

```bash
# Add a remote interactively.
twenty auth login --url <twenty-instance-url> --name dev

# Connect to a local Twenty server.
twenty auth login --url http://localhost:2020

# Add a remote non-interactively.
printf '%s' "$TWENTY_API_KEY" | twenty auth login --with-token --url https://your-twenty-server.com --name production

# List configured remotes.
twenty remote list

# Switch the active remote.
twenty remote use <name>
```

If the server sits behind an authenticating proxy (Cloudflare Access, Google IAP, Pomerium, oauth2-proxy), commands fail with `PROXY_AUTH_REQUIRED`. Ask the user how the proxy authenticates. Never invent or echo credentials. Then save its headers on the remote:

```bash
# Short-lived per-user token: a command that prints "Name: value" lines, rerun when the proxy rejects it.
twenty auth login --url <url> --proxy-header-command 'echo "cf-access-token: $(cloudflared access token -app=<url>)"'

# Fixed service-token headers, repeatable.
twenty auth login --url <url> --proxy-header "CF-Access-Client-Id: <id>" --proxy-header "CF-Access-Client-Secret: <secret>"
```

In CI, set `TWENTY_PROXY_HEADERS` (one `Name: value` per line) or `TWENTY_PROXY_HEADER_COMMAND` instead. Proxy headers are only sent to the remote's API URL and cannot replace `Authorization`.

When the user says "prod", "production", or "workspace de prod", identify the target remote before syncing or deploying. If it is missing, add it with `--name production` or the user-provided name.

## Development Sync

Use the bounded apply command to synchronize app changes with the active remote:

```bash
twenty app apply
```

Do not use bare `twenty app dev` (watch mode). Run `twenty app apply` each time changes need to be synced.

Apply requires an authenticated remote. If authentication fails, re-add or switch the remote before retrying.

Use JSON output to inspect structured errors from a bounded apply:

```bash
twenty app apply --json
```

## Installed Applications

Alpha and prone to breaking changes. The workspace needs the `IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED` feature flag, which a server administrator turns on. Without it, pull writes no file and the server refuses declared applications.

The project of the workspace Custom application can declare the other applications installed in its workspace, one `defineInstalledApplication({ universalIdentifier, name, version })` file each in `src/installed-applications`. These files are not part of the application manifest; the server compares them with the workspace as a separate step. `twenty app pull` writes them. `name` is a label. `version` is one of:

- an exact version such as `'1.2.0'`, never a range: pins the application and turns its auto-upgrade setting off;
- `'auto-upgrade'`: moves it to the latest available version and turns the setting on;
- left out: accepts any installed version, installs the latest one when the application is missing, and leaves the setting alone.

`twenty app plan` lists the applications to install or upgrade, the capabilities they request and the auto-upgrade settings to change. `twenty app apply` makes these changes in the server job that then syncs the metadata, which approves those capabilities and can start the billing of a paid application. `twenty app dev` only warns about them (`APPLICATION_CHANGES_NOT_APPLIED`). Run plan and ask the user before applying them.

An application without a file stays installed unless `--prune` is passed, which uninstalls it with all its data. With no file at all, `--prune` uninstalls every application. Never pass `--prune` with `--yes` without the user's agreement. Remove the code that uses an application in the same change as its file: plan and apply refuse to uninstall an application the manifest still uses.

Plan and apply stop with `INSTALLED_APPLICATIONS_MISMATCH` when an application cannot reach the declared version: it is not registered on the server, is a development application or an OAuth client, has no such version, or is installed at a newer one. They also do when an application to uninstall is still used by the manifest. If the workspace is right, run `twenty app pull`. Otherwise correct the file.

Never add these files to another application: plan, apply, dev and publish refuse them.

## Troubleshooting

Start by identifying which layer is failing:

- Remote/authentication.
- Dev sync or apply.
- Build/package generation.
- Deploy/upload/install.
- Runtime function execution.
- CI/CD environment or secrets.

Collect the minimum useful context before changing configuration:

```bash
sed -n '1,220p' package.json
sed -n '1,220p' src/application-config.ts
twenty remote list
twenty app apply --json
```

For remote or authentication issues:

- Check that the active remote is the intended workspace or server.
- Re-run `twenty auth login --url http://localhost:2020` for local app-dev servers.
- Re-run `twenty auth login --url <url> --name <name>` for remote servers.
- Avoid overwriting a production remote until the target URL is confirmed.
- `PROXY_AUTH_REQUIRED` means a proxy in front of the server sent the request to its sign-in page; configure proxy headers as described under remotes. `PROXY_HEADERS_FAILED` means the proxy header command failed; have the user run it to sign in to the proxy again.

For sync issues:

- Prefer `twenty app apply --json` to get a bounded failure.
- Check generated type or schema errors before editing app entities.
- If the app depends on a changed data model, use `develop-app` to fix the entity definitions.
- `twenty app apply` waits up to two minutes for the deferred operations its sync started (indexes, foreign keys, computed values). A `TIMEOUT` there means the app is applied and those operations are still running; `twenty app dev` does not wait.
- `DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS` means a background data model operation is still running in the workspace; wait for it, then run the command again.

## Build, Deploy, Logs, And Exec

Build before deploy when the user asks for release readiness or when debugging packaging issues:

```bash
twenty app build
```

Publish an app to npm, or publish privately to a configured Twenty server registry:

```bash
twenty app publish
twenty app publish --private --remote production
twenty app install --remote production
```

Before deploying an update, check that `package.json` has a strictly higher semver `version` than the currently deployed version. Re-deploying the same version is rejected. After a private publish, install the deployed version with `twenty app install` when the target workspace should use it.

Use function logs when debugging runtime behavior on the connected server:

```bash
twenty app logs
twenty app logs --name <function-name>
```

Run a logic function manually when testing behavior without its trigger:

```bash
twenty app exec --name <function-name>
twenty app exec --name <function-name> --payload '{"key":"value"}'
```

Uninstall only after confirmation:

```bash
twenty app uninstall
twenty app uninstall --yes
```

While a background data model operation is still running in the workspace, uninstall is refused before anything runs or is deleted (`DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS`); run it again once the operation finishes.

Integration tests install and uninstall the app on their target server, so run them against the isolated test instance (`twenty local start --test`, port `2021`) rather than the dev instance — see `../develop-app/tests.md`.

## Local development environment

`twenty local start` runs a complete local Twenty instance, including web UI,
API, worker and databases. Docker must be running with a local socket context.
No app directory or saved remote is required. Login remains separate:
`twenty auth login --url http://localhost:2020 --name local`.

Use `local status`, `local logs` and `local stop` to inspect and stop it.
`start [version]` preserves existing instances. New instances use the explicit
version, the highest published match for `engines.twenty`, or `latest` when no
range exists. `local upgrade [version]` replaces the image while preserving
ports, data volumes and environment overrides. It rejects downgrades and images
without a valid `APP_VERSION` before replacing the existing instance.

Use `--test` consistently for the separate test instance on port `2021`.
`local reset` deletes that selected instance and its data, and requires explicit
approval; do not supply `--yes` without the user's authorization to delete it.
Stopping an instance preserves data. None of these commands changes remotes.

## CI/CD

Apps generated with `twenty app init` can use GitHub Actions for CI and CD. For deployment automation, check the app's `.github/workflows/` files and configure:

- `TWENTY_DEPLOY_URL`
- `TWENTY_DEPLOY_API_KEY`

Do not put API keys in source files. Use the repository or CI secret store.
