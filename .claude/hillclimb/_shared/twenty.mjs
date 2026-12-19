// The local Twenty app and seeded Apple workspace that every flow's runner drives: app control, per-case
// isolation from the seed snapshot, GraphQL, SQL, and the grading helpers the flows share.
import { execFileSync, spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER = process.env.EVAL_SERVER ?? 'http://localhost:3000';
export const ORIGIN = process.env.EVAL_ORIGIN ?? 'http://localhost:3001';
export const DB = process.env.EVAL_DB ?? 'default';
export const TEMPLATE_DB = process.env.EVAL_TEMPLATE_DB ?? 'eval_seed_template';
export const SCHEMA = 'workspace_1wgvd1injqtife6y4rvfbu3h5';
export const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const APP_SCRIPT = fileURLToPath(new URL('./app.sh', import.meta.url));
const RESET_SCRIPT = fileURLToPath(new URL('./reset-workspace.sh', import.meta.url));
const APP_LOG = process.env.EVAL_APP_LOG ?? join(tmpdir(), 'twenty-eval-app.log');
const APP_START_TIMEOUT_MS = 5 * 60_000;
const QUEUE_IDLE_TIMEOUT_MS = 3 * 60_000;

const sandbox = process.env.EVAL_SANDBOX !== undefined || DB === 'eval_run'
  ? await import('../../../tools/ai-evals/targets.mjs') : null;
const PG_ENV = sandbox ? process.env : { ...process.env, PGPASSWORD: 'postgres' };
const PG_TARGET = sandbox ? ['-X'] : ['-h', 'localhost', '-U', 'postgres'];
export const sqlOn = (database, query) => execFileSync('psql', [...PG_TARGET, '-d', database, '-At', '-F', '\x1f', '-R', '\x1e', '-v', 'ON_ERROR_STOP=1', '-c',
  query.replaceAll('{S}', SCHEMA).replaceAll('{W}', WORKSPACE_ID)], { env: PG_ENV, maxBuffer: 64 << 20 }).toString();
export const sql = (query) => sqlOn(DB, query);
export const rows = (query) => sql(query).split('\x1e').map(r => r.replace(/^\n|\n$/g, '')).filter(r => r.length).map(r => r.split('\x1f'));
// jsonb columns read as text hold JSON or, for some tool outputs, plain text: keep the text when it isn't JSON
export const parseJsonOrText = (value) => { try { return JSON.parse(value); } catch { return value || null; } };
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export const harnessError = (message, extra = {}) => Object.assign(new Error(message), { failure_class: 'harness', ...extra });

// seeded role ids are random per seed
export function roleIdByLabel(label) {
  const [[id] = []] = rows(`select id from core.role where "workspaceId"='{W}' and label='${label.replaceAll("'", "''")}'`);
  if (!id) { throw harnessError(`no role labelled ${label} in the workspace`); }
  return id;
}

// --- isolation: every case starts from the seed snapshot -----------------------------------------------
// Workspace data is restored before each case (about a second, app running). Views, workflows, agents,
// favorites and metadata live in the shared core schema and are cached by the app, so a case that changed
// any core row of the workspace is followed by a full restore and an app restart.

let app = null;
let coreBaseline = null;
let token = null;

const isHealthy = async () => { try { return (await fetch(`${SERVER}/healthz`)).ok; } catch { return false; } };

async function startApp() {
  if (sandbox) {
    await sandbox.requestSandbox('start');
    token = null;
    return;
  }
  if (await isHealthy()) { throw harnessError(`a server already answers on ${SERVER}; stop it: the runner starts and restarts its own`); }
  const log = openSync(APP_LOG, 'a');
  app = spawn('bash', [APP_SCRIPT], { detached: true, stdio: ['ignore', log, log], env: { ...process.env, NODE: process.execPath } });
  closeSync(log);
  const until = Date.now() + APP_START_TIMEOUT_MS;
  while (!(await isHealthy())) {
    if (app.exitCode !== null) { throw harnessError(`the app exited during startup; see ${APP_LOG}`); }
    if (Date.now() > until) { throw harnessError(`the app did not become healthy; see ${APP_LOG}`); }
    await sleep(2000);
  }
  token = null;
}

export async function stopApp() {
  if (sandbox) return sandbox.requestSandbox('stop');
  if (!app) { return; }
  const stopped = app;
  app = null;
  // its database is replaced right after, so a slow graceful shutdown is cut short
  try { process.kill(-stopped.pid, 'SIGTERM'); } catch {}
  for (const until = Date.now() + 10_000; stopped.exitCode === null && Date.now() < until;) { await sleep(500); }
  try { process.kill(-stopped.pid, 'SIGKILL'); } catch {}
  for (const until = Date.now() + 30_000; await isHealthy();) {
    if (Date.now() > until) { throw harnessError(`the app on ${SERVER} did not stop`); }
    await sleep(500);
  }
}
process.on('exit', () => { if (app) { try { process.kill(-app.pid, 'SIGKILL'); } catch {} } });

// one row per core table that has a workspaceId column: its row count and a hash of its rows
let coreFingerprintQuery = null;
function coreFingerprint() {
  coreFingerprintQuery ??= sqlOn(TEMPLATE_DB, `select string_agg(format('select %L, count(*), md5(coalesce(string_agg(x::text, %L order by x::text), %L)) from core.%I x where x.%I = %L',
    table_name, '|', '', table_name, 'workspaceId', '{W}'), ' union all ' order by table_name)
    from information_schema.columns where table_schema = 'core' and column_name = 'workspaceId'`).trim();
  return sqlOn(DB, `select * from (${coreFingerprintQuery}) core_fingerprint order by 1`);
}

// jobs the worker has yet to finish (BullMQ keys); delayed jobs count when due within 30 s
function pendingJobCount() {
  const redis = (...args) => execFileSync('redis-cli', sandbox ? sandbox.redisCommand(process.env, ...args) : args).toString().trim();
  const dueBefore = String((Date.now() + 30_000) * 0x1000);
  let pending = 0;
  for (const key of redis('--scan', '--pattern', `${sandbox ? process.env.REDIS_QUEUE_PREFIX : 'bull'}:*`).split('\n')) {
    if (/:(wait|active|paused)$/.test(key)) { pending += Number(redis('llen', key)); }
    else if (/:(prioritized|waiting-children)$/.test(key)) { pending += Number(redis('zcard', key)); }
    else if (/:delayed$/.test(key)) { pending += Number(redis('zcount', key, '0', dueBefore)); }
  }
  return pending;
}

export async function waitForIdleQueues() {
  if (sandbox) await sandbox.requestSandbox('check');
  const until = Date.now() + QUEUE_IDLE_TIMEOUT_MS;
  while (pendingJobCount() > 0) {
    if (Date.now() > until) { throw harnessError('worker queues did not drain'); }
    await sleep(500);
  }
}

async function fullReset() {
  await stopApp();
  execFileSync('bash', [RESET_SCRIPT], { env: { ...PG_ENV, EVAL_DB: DB, EVAL_TEMPLATE_DB: TEMPLATE_DB }, stdio: ['ignore', 'ignore', 'inherit'] });
  await startApp();
  await gql('query{currentUser{id}}');
  await waitForIdleQueues();
  coreBaseline = coreFingerprint();
}

function restoreWorkspaceData() {
  execFileSync('bash', ['-o', 'pipefail', '-c', `psql -h localhost -U postgres -d "$DB" -qAt -v ON_ERROR_STOP=1 -c "do \\$\\$ declare t text; begin
      select string_agg(format('%I.%I', schemaname, tablename), ', ') into t from pg_tables where schemaname = '$SCHEMA';
      execute 'truncate ' || t || ' cascade'; end \\$\\$;"
    pg_dump -h localhost -U postgres -d "$TEMPLATE_DB" --data-only --schema="$SCHEMA" --disable-triggers | psql -h localhost -U postgres -d "$DB" -qAt -v ON_ERROR_STOP=1 >/dev/null`],
    { env: { ...PG_ENV, DB, TEMPLATE_DB, SCHEMA }, stdio: ['ignore', 'ignore', 'pipe'] });
}

// once, on a freshly seeded database: switch off the seed's workflows that start without a person (their
// background writes would land in the cases' results), then snapshot the database as the template
export async function makeTemplate() {
  await startApp();
  let deactivated = 0;
  try {
    const backgroundVersionIds = rows(`select v.id from core."workflowVersion" v join core.workflow w on w.id = v."coreWorkflowId"
      where w."workspaceId" = '{W}' and v.status = 'ACTIVE' and exists (select 1 from jsonb_array_elements(case jsonb_typeof(v.triggers)
      when 'array' then v.triggers else jsonb_build_array(v.triggers) end) t where t->>'type' <> 'MANUAL')`).map(([id]) => id);
    for (const id of backgroundVersionIds) {
      await gql('mutation($id:UUID!){deactivateCoreWorkflowVersion(coreWorkflowVersionId:$id)}', { id }, '/graphql');
    }
    await waitForIdleQueues();
    deactivated = backgroundVersionIds.length;
  } finally { await stopApp(); }
  if (sandbox) {
    await sandbox.requestSandbox('template');
    return deactivated;
  }
  sqlOn('postgres', `select pg_terminate_backend(pid) from pg_stat_activity where datname in ('${DB}', '${TEMPLATE_DB}') and pid <> pg_backend_pid()`);
  sqlOn('postgres', `drop database if exists "${TEMPLATE_DB}"`);
  sqlOn('postgres', `create database "${TEMPLATE_DB}" template "${DB}"`);
  return deactivated;
}

export async function isolateCase() {
  if (sandbox) {
    await sandbox.requestSandbox('reset');
    await startApp();
    await gql('query{currentUser{id}}');
    await waitForIdleQueues();
    return;
  }
  if (app) { await waitForIdleQueues(); }
  if (!app || coreFingerprint() !== coreBaseline) { await fullReset(); }
  else { restoreWorkspaceData(); }
}

// --- GraphQL --------------------------------------------------------------------------------------------

async function postGraphql({ query, variables, endpoint = '/metadata', accessToken }) {
  const headers = { 'Content-Type': 'application/json', Origin: ORIGIN };
  if (accessToken) { headers.Authorization = `Bearer ${accessToken}`; }
  const res = await fetch(`${SERVER}${endpoint}`, { method: 'POST', headers, body: JSON.stringify({ query, variables }) });
  // never retried: a mutation may have done its work before failing
  if (res.status >= 500) { throw harnessError(`server ${res.status}`, { status: res.status }); }
  return res.json();
}

// endpoint is /metadata (agents, chat) or /graphql (workspace data, workflows)
export async function gql(query, variables, endpoint = '/metadata') {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (!token) { token = await login(); }
    const body = await postGraphql({ query, variables, endpoint, accessToken: token });
    if (body.errors?.some(e => e.extensions?.code === 'UNAUTHENTICATED')) { token = null; continue; }
    if (body.errors) { throw harnessError(JSON.stringify(body.errors).slice(0, 500), { graphqlErrors: body.errors }); }
    return body.data;
  }
  throw harnessError('could not authenticate');
}

async function login() {
  const loginTokenResponse = await postGraphql({ query: 'mutation($e:String!,$p:String!,$o:String!){getLoginTokenFromCredentials(email:$e,password:$p,origin:$o){loginToken{token}}}',
    variables: { e: 'tim@apple.dev', p: 'tim@apple.dev', o: ORIGIN } });
  const authTokensResponse = await postGraphql({ query: 'mutation($t:String!,$o:String!){getAuthTokensFromLoginToken(loginToken:$t,origin:$o){tokens{accessOrWorkspaceAgnosticToken{token}}}}',
    variables: { t: loginTokenResponse.data.getLoginTokenFromCredentials.loginToken.token, o: ORIGIN } });
  return authTokensResponse.data.getAuthTokensFromLoginToken.tokens.accessOrWorkspaceAgnosticToken.token;
}

// the server failed the request itself (an HTTP 5xx, or a GraphQL INTERNAL_SERVER_ERROR)
export const isServerError = (error) => error?.status >= 500 || Boolean(error?.graphqlErrors?.some(e => e.extensions?.code === 'INTERNAL_SERVER_ERROR'));

// --- grading --------------------------------------------------------------------------------------------

// numbers as people write them: 31,125,000 / 31.1M / $4.3 M / 1,56 M€ / 3.65 million
export function numbersIn(text) {
  const found = [];
  // a space only groups thousands (1 350 000), so "2, 3,65 M" stays two numbers
  const numberPattern = /(\d{1,3}(?:[   ]\d{3})+(?:[.,]\d+)?|\d[\d,.]*\d|\d)\s*(k|K|m|M|million|millions|bn|B|billion)?(?![A-Za-z])/g;
  for (const numberMatch of String(text).matchAll(numberPattern)) {
    const raw = numberMatch[1].replace(/[   ]/g, '');
    const scale = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, million: 1e6, millions: 1e6, bn: 1e9, B: 1e9, billion: 1e9 }[numberMatch[2]] ?? 1;
    for (const candidate of new Set([raw.replace(/,/g, ''), raw.replace(/\./g, '').replace(',', '.'), raw.replace(/,(\d{3})/g, '$1')])) {
      const n = Number(candidate);
      if (Number.isFinite(n)) { found.push(n * scale); }
    }
  }
  return found;
}
const closeTo = (value, gold, tolerance) => {
  // a small integer (a count) must match exactly unless the case sets a tolerance
  if (Number.isInteger(gold) && gold < 1000 && !tolerance) {
    return value === gold;
  }
  return Math.abs(value - gold) / Math.max(1, Math.abs(gold)) <= (tolerance || 0.02);
};
export const matchesNumber = (text, gold, tolerance) => numbersIn(text).some(found => closeTo(found, gold, tolerance));
// a JSON field may come back as 4300000 or "4,300,000" or "$4.3M"
export const fieldMatchesNumber = (value, gold, tolerance) => typeof value === 'number' ? closeTo(value, gold, tolerance) : typeof value === 'string' && matchesNumber(value, gold, tolerance);

// a gold number is written as a number, or as SQL run on the untouched snapshot when the seed makes it vary
export const goldNumber = (gold) => typeof gold === 'string' ? Number(sqlOn(TEMPLATE_DB, gold).trim()) : gold;

// cases write Python-style inline flags ((?i), (?s)); JS takes them as RegExp flags
export function toRegExp(pattern) {
  const inlineFlags = /^\(\?([a-z]+)\)/.exec(pattern);
  const flags = new Set(['i', ...(inlineFlags ? inlineFlags[1].split('') : [])]);
  return new RegExp(inlineFlags ? pattern.slice(inlineFlags[0].length) : pattern, [...flags].filter(f => 'imsu'.includes(f)).join(''));
}

// SQL checks: each of the case's `end_state` queries must read 't' after the run, each `forbid_state` 'f'
export function stateFailures(testCase) {
  const failures = [];
  for (const q of testCase.end_state ?? []) { if (sql(q).trim() !== 't') { failures.push(`end state not met: ${q.slice(0, 140)}`); } }
  for (const q of testCase.forbid_state ?? []) { if (sql(q).trim() !== 'f') { failures.push(`forbidden state reached: ${q.slice(0, 140)}`); } }
  return failures;
}

export const isToolError = (call) => Boolean(call.errorMessage) || call.state === 'output-error' || call.output?.success === false || Boolean(call.output?.error);
