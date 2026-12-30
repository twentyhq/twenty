# Workspace applications POC

Throwaway. Sales and Support are two local applications in one workspace. Support depends on Sales: a relation from `ticket` to `deal`, and a view on `deal` with a `createdAt` column.

`projects/a/sales` and `projects/a/support` are the result of `twenty app pull` after editing both through the metadata API. `projects/a/custom` is the workspace custom application of the same workspace, pulled the same way: `memo`, created without naming an application, plus the seeded demo content. It is not promoted to the second workspace. The scripts regenerate all three, with new object, field and view identifiers each time.

## Replay

Needs local Postgres and Redis. Uses its own database, Redis db 14 and port 3140. Install dependencies and build `twenty-shared`, `twenty-sdk`, `twenty-client-sdk` and `twenty-cli` first.

```bash
./setup-server.sh        # once: creates and seeds the database
./reset.sh               # back to the seed, server stopped
./serve.sh               # in another terminal
./demo.sh create edit records pull pull-custom promote plan-apply check
WORKSPACE=b ./demo.sh records roundtrip
./observe.sh edit-in-a uninstall-sales reapply-sales reapply-support
./observe.sh uninstall-support uninstall-sales cycle reapply-sales reapply-support
```

To see the failure the pull change fixes: `TWENTY_DEPENDENCY_APPLICATIONS= ./demo.sh create edit pull promote plan-apply` after a reset.
