# Source this file. Everything is isolated: own database, Redis db 14, port 3140, own CLI home.
export POC_ROOT="$(git rev-parse --show-toplevel)"
export POC_HOME="${POC_HOME:-$HOME/.cache/twenty-workspace-applications-poc}"
export NODE_ENV=development
export PG_DATABASE_URL=postgres://postgres:postgres@localhost:5432/workspace_applications_poc
export REDIS_URL=redis://localhost:6379/14
export NODE_PORT=3140
export SERVER_URL=http://localhost:3140
export FRONTEND_URL=http://localhost:3141
export APP_SECRET=replace_me_with_a_random_string
export SIGN_IN_PREFILLED=true
export IS_MULTIWORKSPACE_ENABLED=true
export IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS=false
export TELEMETRY_ENABLED=false
export LOGIC_FUNCTION_TYPE=LOCAL
export STORAGE_LOCAL_PATH="$POC_HOME/storage"
export WORKSPACE_A=20202020-1c25-4d02-bf25-6aeccf7ea419
export WORKSPACE_B=3b8e6458-5fc1-4e63-8563-008ccddaa6db
export PROJECTS="$POC_ROOT/poc-workspace-applications/projects"
[ -f "$POC_HOME/keys.sh" ] && . "$POC_HOME/keys.sh" || true
