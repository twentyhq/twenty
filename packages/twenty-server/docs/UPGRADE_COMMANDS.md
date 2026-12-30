# Upgrade Commands

The upgrade process relies on two types of commands:

- **Instance commands** — schema and data migrations that run once at the instance level (replacing raw TypeORM migrations).
- **Workspace commands** — commands that iterate over all active or suspended workspaces to apply per-workspace changes.

Both are registered via decorators and automatically discovered by the upgrade pipeline.

## Instance Commands

### Generating an instance command

```bash
npx nx run twenty-server:database:migrate:generate --name <name> --type <fast|slow>
```

This generates a timestamped file and auto-registers it in `instance-commands.constant.ts` — do not edit that file manually.

### Fast instance commands

Fast commands run immediately during the upgrade. They are used for schema changes that could introduce breaking inconsistencies between the database and the server if delayed.

A fast command implements `FastInstanceCommand` and provides `up` / `down` methods:

```ts
@RegisteredInstanceCommand('1.22.0', 1775758621017)
export class AddWorkspaceIdToTotoFastInstanceCommand
  implements FastInstanceCommand
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."toto" ADD "workspaceId" uuid`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."toto" DROP COLUMN "workspaceId"`,
    );
  }
}
```

### Slow instance commands

Use slow instance commands for potentially long-running data migrations and for new columns on heavily used core tables, such as `workspace`. A slow command can contain only schema changes; leave `runDataMigration` empty when no data backfill is needed.

For new columns, annotate each entity property with `@WasIntroducedInUpgrade` pointing to the introducing command. Introduce query selections, API exposure, cache projections, generated client contracts and frontend usage only after the containing version is deployed and the slow upgrade has completed. Older released commands retain their original classification.

The `upgrade` command runs slow commands in sequence. With `run-instance-commands`, pass `--include-slow` to include them.

A slow command implements `SlowInstanceCommand`, which extends `FastInstanceCommand` with an additional `runDataMigration` method that executes before `up`:

```ts
@RegisteredInstanceCommand('1.22.0', 1775758621018, { type: 'slow' })
export class BackfillWorkspaceIdSlowInstanceCommand
  implements SlowInstanceCommand
{
  async runDataMigration(dataSource: DataSource): Promise<void> {
    // Backfill logic (can be slow — e.g. iterating over workspaces, cache recomputation)
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."toto" ALTER COLUMN "workspaceId" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."toto" ALTER COLUMN "workspaceId" DROP NOT NULL`,
    );
  }
}
```

When an immediate column addition is appropriate, a common pattern is to pair a **fast** command (add a nullable column) with a **slow** command (backfill existing rows, then set `NOT NULL`). New columns on heavily used tables follow the slow-command rollout above.

## Workspace Commands

Workspace commands run per-workspace logic across all active or suspended workspaces. They are registered with the `@RegisteredWorkspaceCommand` decorator alongside nest-commander's `@Command` decorator:

```ts
@RegisteredWorkspaceCommand('1.22.0', 1780000002000)
@Command({
  name: 'upgrade:1-22:backfill-standard-skills',
  description:
    'Backfill standard skills for existing workspaces',
})
export class BackfillStandardSkillsCommand
  extends ActiveOrSuspendedWorkspaceCommandRunner
{
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    // inject any services you need
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    // Per-workspace logic goes here
    // options.dryRun, options.verbose are available for free
  }
}
```

The base class `ActiveOrSuspendedWorkspaceCommandRunner` handles workspace iteration and provides `--dry-run`, `--verbose`, and workspace filter options automatically.

### Applying a migration matrix: side-effect vs legacy path

Commands that build a metadata migration go through `WorkspaceMigrationValidateBuildAndRunService`. Two entry points exist:

- `validateBuildAndRunWorkspaceMigration` (default): runs the operation matrix through the metadata side-effect engine (`expandWithSideEffects`) before building. The engine injects and cascades engine-owned companions (system fields and relations, the `searchVector` field and its GIN index, `searchFieldMetadata` rows, unique backing indexes). This is what the live API and application manifests rely on, so commands that create or mutate custom or application-owned metadata should use it.
- `validateBuildAndRunLegacyWorkspaceMigration`: skips side-effect expansion and applies the matrix literally, exactly as it was authored.

The side-effect engine landed in v2.19. Commands authored before then declared their companions explicitly and were never designed to flow through the engine. Running them through it retroactively changes their behavior: it can hard-fail on reserved-identifier collisions (`RESERVED_SYSTEM_UNIVERSAL_IDENTIFIER`) and silently create rows the command never intended (for example, the deterministic `searchFieldMetadata` rows that the standalone `upgrade:2-16:backfill-search-field-metadata` backfill then re-inserts, hitting `IDX_SEARCH_FIELD_METADATA_OBJECT_FIELD_UNIQUE`).

twenty standard metadata never flows through the engine either: `twenty-standard` declares its companions itself and syncs through the FromTo path. An upgrade command that mutates twenty standard entities (`isSystemBuild: true` with the twenty standard application universal identifier, for example updating a standard `commandMenuItem`) must apply its matrix literally with the legacy method whatever its target version, as `upgrade:2-41:move-message-campaign-commands-to-campaign-flag` and `upgrade:2-42:unpin-creation-commands-on-record-selection` do.

Rule of thumb:

- Operations on **twenty standard** metadata, any version → use the **legacy** method.
- Target version **< 2.19** → use the **legacy** method.
- Target version **>= 2.19** on custom or application-owned metadata → use the default side-effect method.

All pre-2.19 commands follow this rule, including `upgrade:2-10:sync-call-recording-standard-objects`: it builds its create-set from the static twenty-standard definition (which declares all of `callRecording`'s fields, including the `searchVector` system field) and runs it through the legacy path so nothing is injected on top. Its matrix contains no `searchFieldMetadata` operations; the deterministic rows are created later in the same upgrade pipeline by `upgrade:2-16:backfill-search-field-metadata`, which derives them from the standard definition.

Known gap: the static definition does not yet declare `callRecording`'s `searchVector` GIN index (every other searchable standard object declares its GIN index statically), so workspaces upgrading through 2-10 on the legacy path create the `searchVector` column unindexed. The static declaration plus a backfill for already-upgraded workspaces land in a follow-up (twentyhq/core-team-issues#2672), which must ship in the same release as this legacy path.

## Keeping command code in the command

An upgrade command is frozen once released: self-hosters can jump several versions in one upgrade, so the code that runs for them is whatever the current release ships for that old command. Two rules follow.

- **Command logic lives in its version folder.** Helpers, SQL builders, constants and legacy formats that only a command needs go under `upgrade-version-command/<version>/` (or its `utils/`), never in `src/engine` or `src/modules`. Generic primitives (flat-entity utils, schema managers, repositories) are fine to call. The `twenty/no-runtime-import-from-upgrade-command` lint rule rejects runtime imports from `upgrade-version-command/`, except the `*-upgrade-command-name.constant` files that upgrade-aware entities use.
- **Runtime code never branches on migration state.** Do not teach the runtime to serve both the old and the new shape. When a runtime must not run against a workspace mid-migration, fence it with one explicit check and remove that check once the command leaves the cross-upgrade window.
- **A workspace command the new runtime depends on needs a fence, or must be safe without one.** On cloud the new version serves traffic before the command reaches every workspace. Instance commands get this from the upgrade-aware decorators; workspace commands do not, so decide which one applies when you write the command.

A command should also not reach into runtime services to do its work. Their behavior changes with every release; the command's must not.

## Keeping workspace commands cheap

A workspace command runs once per workspace (about 6k on cloud), one after another unless `--max-workers` is set, on the primary database while it serves traffic. Whatever it costs per workspace is paid 6k times: 10 ms is a minute of writer time, 200 ms is twenty.

- **Prefer idempotent DDL to reading first.** `ADD COLUMN IF NOT EXISTS` and `DROP COLUMN IF EXISTS` (`WorkspaceSchemaColumnManagerService`, `shouldSkipExistingColumns`) need no lookup at all.
- **Scope every catalog lookup to named tables.** The command already knows its tables from the workspace cache. Filter `pg_class` with `relname = ANY(...)` or `pg_attribute` with `attrelid = to_regclass(...)`, as `2-38/utils/read-existing-column-names-by-table-name.util.ts` does. Never filter `information_schema` or `pg_class` by schema alone: there is no index on the schema, so each call scans the catalog of every workspace, and it grows with each one. In 2.65 that cost about 200 ms per workspace and held the writer at 80% CPU for 30 minutes. The `twenty/no-unscoped-catalog-query` lint rule rejects these queries.

## Running workspaces in parallel

`upgrade --max-workers <n>` (1 by default, 4 at most) upgrades up to n workspaces at once in a single process. Each workspace still runs its pending commands in order, and an instance command still waits for every workspace to finish the segment before it. Any workspace command can therefore run for several workspaces at the same time, so it must be safe for that:

- **Keep per-workspace state out of the command.** One command instance serves every worker. Caching what is the same for every workspace is fine; anything that depends on the workspace stays local to `runOnWorkspace`.
- **Leave instance-wide work to instance commands.** Core-schema DDL and writes shared by every workspace belong in an instance command. A "run once" flag in a workspace command does not protect them: an `await` separates the check from the work, so several workers pass it together.
- **Expect n times the load.** The per-workspace cost above is paid by n workspaces at once on the primary, and each worker uses its own database connections, so keep n well under `PG_POOL_MAX_CONNECTIONS`.

Two older commands break the second rule: `1-21 add-global-key-value-pair-unique-index` and `2-23 upgrade-people-data-labs-application` run instance-wide DDL behind a run-once flag. Upgrade an instance from before 2.23 with the default of 1 worker.

## Pausing when the database is under pressure

Every `upgrade` samples Postgres every 10 seconds and logs an `event=database.sample` line: active sessions, lock waiters, connections, the oldest open transaction and the WAL write rate. When two samples in a row are over a limit (see `evaluate-database-pressure.util.ts`), it pauses: workspaces in progress finish, but no new one starts. Three healthy samples in a row resume it. While paused, every sample line, failed ones included, also says how long the pause has lasted, how many workspaces wait and when the run would fail, and each held-back workspace logs `event=workspace.waiting`. Replica lag is not a signal: Aurora readers are not in `pg_stat_replication`, so on Cloud it only ever measured CDC consumers like ClickPipes, which confirm their position in batches. A workspace held back for 10 minutes fails the run, which resumes from where it stopped once rerun; time paused while no workspace waits, such as during an instance command, does not count. Instance commands are never paused. `--disable-database-pause` keeps the samples in the logs but never pauses, for when a limit fires on a healthy database. The self-host Docker images pass it, so self-hosted upgrades never pause.

Without `pg_monitor` on the database role, Postgres hides other roles' sessions from the samples. CPU is not a pause signal, so load from many cheap queries, like the 2.65 catalog scans, shows only as a rising `activeSessions`.

## Adding a sub-field to a composite type

Every read of a composite field selects the columns of all the sub-fields its composite type declares. Code that declares a sub-field serves every workspace as soon as it deploys, while a workspace command adds the column one workspace at a time. Split the change across two releases:

1. **Release N: provision the column.** List the sub-field in `PROVISIONED_COMPOSITE_PROPERTIES`, so field creation, rename and deletion handle its column and no field can take its name, and add a workspace command that adds the column to existing fields. Nothing reads or writes it.
2. **Release N+1: declare it.** Move the sub-field from `PROVISIONED_COMPOSITE_PROPERTIES` to its composite type. The code that reads or writes it must not ship in release N.

The column is named like any sub-field column, `<field><SubField>`. A field of the same object may already have that name: the workspace command of release N must fail on such a workspace rather than share the column.

An earlier version's command can still update the field before release N's command reaches the workspace, for example when upgrading from an old version. So a change to a composite field's name, default value or nullability first adds any of its sub-field columns that are missing.

## Execution Order

Within a given version of Twenty, the upgrade pipeline runs commands in this order, sorted by timestamp within each group:

1. **Instance fast** commands
2. **Instance slow** commands
3. **Workspace commands**

Workspace commands run across all active/suspended workspaces, one workspace at a time by default (see [Running workspaces in parallel](#running-workspaces-in-parallel)). Each workspace runs its commands in order.

## Dry run

`upgrade --dry-run` stops as soon as it reaches an instance command, logging `Dry run stopped before instance step "<name>"`. It does not execute that command or any later step, and records nothing in `upgradeMigration`.

If the run starts within a workspace segment, pending workspace commands run with `options.dryRun` set until the next instance command or the end of the sequence. Each workspace command is responsible for simulating its own changes. Dry runs cannot preview the full upgrade sequence because later workspace commands may depend on schema changes made by preceding instance commands.

## Interrupting a run (Ctrl+C, SIGTERM)

Ctrl+C during an `upgrade` stops it gracefully: the workspaces being processed (one, or up to `--max-workers`) finish their commands, then the run stops instead of starting the next one. Ctrl+C again forces an immediate exit, leaving every command in progress unfinished.

Rerun the command to resume. Nothing is rolled back, and the run picks up from the last command recorded in `upgradeMigration`.

Expect the first Ctrl+C to look like it did nothing while a long step is running: it takes effect once the step ends.

### Running detached

A foreground command dies with the shell that started it, so a dropped `kubectl exec` tunnel, a closed laptop or an expired VPN kills the run. `scripts/command-background.sh` wraps any nest command in its own session with no controlling terminal and streams the output from a log file instead. Use it for long runs (typically `upgrade`) over `kubectl exec` or SSH; foreground is still right locally and in CI.

```bash
yarn command:prod:background <command> [args]   # start detached, then stream the log
yarn command:prod:background:logs               # re-attach from another shell
yarn command:prod:background:stop               # graceful stop; --now immediate, --force SIGKILL
```

`<command> [args]` is forwarded verbatim to `node dist/command/command`, so `yarn command:prod:background upgrade -w <id>` is the detached form of `yarn command:prod upgrade -w <id>`. For `upgrade` the accepted args are `-d/--dry-run`, `-v/--verbose`, `-w/--workspace-id <id>` (repeatable), `--start-from-workspace-id <id>`, `--workspace-count-limit <n>`, `--max-workers <n>` (1 to 4), `--disable-database-pause`. The two workspace selectors are mutually exclusive. `--include-slow` is not among them, it belongs to `run-instance-commands`.

Ctrl+C detaches the stream only, and `logs` takes any number of concurrent readers. `logs` reports whether a run is alive before streaming, and on a finished one prints the verdict and the log tail rather than following a log that will never grow again: a segment can run for minutes without printing, so a silent log alone cannot tell a slow step from a dead process.

`stop` has three tiers, three explicit invocations with no timed escalation between them, since a segment can take many minutes and a timer would defeat the graceful path. Each prints the log tail after signalling. Only the node process is signalled, never the process group, which would also kill the wrapper that records the exit code. Graceful handling belongs to the command, not the wrapper: `upgrade` traps `SIGTERM` and stops at its next boundary, but a command without a handler dies immediately with the same exit `143`.

| Invocation | Signal | Effect |
| --- | --- | --- |
| `stop` | one `SIGTERM` | stops at the next boundary, exit `143` |
| `stop --now` | two spaced `SIGTERM`s | immediate exit, step in progress left unfinished |
| `stop --force` | `SIGKILL` | no boundary, a multi-transaction command may leave partial work |

The wrapper outlives node and appends an `EXIT=<code>` line, which is what `logs` translates:

| Log | Meaning |
| --- | --- |
| `EXIT=0` | completed |
| `EXIT=130` / `EXIT=143` | graceful stop on `SIGINT` / `SIGTERM` |
| `EXIT=137` | `SIGKILL`ed, from `stop --force` or an OOM kill |
| any other `EXIT=` | failed |
| no `EXIT=` line | killed without a graceful stop, wrapper included (pod replaced, host lost) |

A graceful stop is always safe to rerun: nothing is rolled back and the run resumes from the last command recorded in `upgradeMigration`, each workspace either fully done with its segment or untouched. Rerunning after a forced kill relies on commands being idempotent.

Limits of this mode:

- Ctrl+C cannot reach a detached run, so `stop` is the only graceful entry point and `130` only ever appears on foreground runs.
- Log and PID files live in `/tmp` in the container (`TWENTY_COMMAND_LOG_FILE`, `TWENTY_COMMAND_PID_FILE`) and are lost with the pod. There is a single PID and log file, so the wrapper runs one background command at a time per machine, enforced by a `flock` on `<pid file>.lock` held for the lifetime of the run.
- The start refusal only sees this container. Nothing in `upgrade` prevents two concurrent sequences either: `upgradeMigration` has no in-progress state and the sequence runner takes no advisory lock. One upgrade at a time is an operational rule, not an enforced one.
- Needs `setsid`, present in the runtime image and on Linux, absent on macOS where `start` refuses and points at the foreground command.
- `terminationGracePeriodSeconds` does not apply. PID 1 in the command-runner pod is `tail -f /dev/null`, so on pod deletion the detached process is torn down without ever receiving `SIGTERM`.

## Shipping a command for a future version (deferred drops)

You can write a command for a version listed in `TWENTY_NEXT_VERSIONS` — typically the second half of a zero-downtime migration, e.g. dropping a column one release after its replacement ships. Pass the target version to the generator:

```bash
npx nx run twenty-server:database:migrate:generate --name <name> --type fast --version 2.20.0
```

It registers and boots (versions are validated against `TWENTY_ALL_VERSIONS`) but stays **dormant** — the sequence only runs `TWENTY_CROSS_UPGRADE_SUPPORTED_VERSIONS` (previous + current). It activates automatically when `nx version:bump` promotes the version to current.

CI rejects changes to next version directories by default, so add the `ci:allow-next-version-upgrade-mutation` label to the PR to confirm the command is meant for a future version.

**Caveat:** `@WasRemovedInUpgrade` / `@WasIntroducedInUpgrade` are validated against the active sequence, so a decorator pointing at a still-dormant next-version command fails boot with `unknown-step-name`. For a deferred drop, keep the entity's `WasRemovedInUpgrade<T>` type wrapper now and add the decorator only once the version is current.

**Previous-release servers select the column while the drop runs**, so the release before the drop has to stop selecting it. If no older command reads the column through its entity, set `select`, `insert` and `update` to `false` on it. If one does, hiding it outright breaks upgrades that still have to run that command: point `@WasRemovedInUpgrade` at the last command that needs the column, with `isDropDeferred: true`. The column is then readable up to that step and hidden after it, and stays in the table definition so that no drop is generated. Once the drop's version is current, point the decorator at the drop command and remove the option.

See the CI workflows for how upgrade commands are exercised in continuous integration.
