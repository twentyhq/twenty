#!/bin/sh
set -e

setup_and_migrate_db() {
    if [ "${DISABLE_DB_MIGRATIONS}" = "true" ]; then
        echo "Database setup and migrations are disabled, skipping..."
        return
    fi

    echo "Running database setup and migrations..."

    # Run setup and migration scripts
    is_initialized=$(psql -tAc "SELECT to_regclass('core.\"upgradeMigration\"') IS NOT NULL OR (to_regnamespace('core') IS NOT NULL AND EXISTS (SELECT 1 FROM pg_namespace WHERE nspname ~ '^workspace_'))" ${PG_DATABASE_URL})
    if [ "$is_initialized" = "f" ]; then
        echo "Database is not initialized, running migrations."
        yarn database:init:prod
    fi

    # Only metadata caches: other namespaces hold sync and job state that a restart must keep
    if ! yarn command:prod cache:flush --namespace engine:workspace,engine:core-entity; then
        echo "Warning: Failed to flush cache before upgrade, but continuing startup..."
    fi

    if ! yarn command:prod upgrade --disable-database-pause; then
        echo "Warning: Upgrade completed with errors. Some workspaces may not be fully migrated. Check logs for details."
    fi

    if ! yarn command:prod cache:flush --namespace engine:workspace,engine:core-entity; then
        echo "Warning: Failed to flush cache after upgrade, but continuing startup..."
    fi

    echo "Successfully migrated DB!"
}

register_background_jobs() {
    if [ "${DISABLE_CRON_JOBS_REGISTRATION}" = "true" ]; then
        echo "Cron job registration is disabled, skipping..."
        return
    fi

    echo "Registering background sync jobs..."
    if yarn command:prod cron:register:all; then
        echo "Successfully registered all background sync jobs!"
    else
        echo "Warning: Failed to register background jobs, but continuing startup..."
    fi
}

setup_and_migrate_db
register_background_jobs

# Continue with the original Docker command
exec "$@"
