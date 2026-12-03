// Keeps one INSERT well under Postgres' 65535 bind parameter limit for the widest metadata tables.
export const MAX_WORKSPACE_MIGRATION_CREATE_BATCH_SIZE = 500;
