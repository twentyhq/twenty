#!/usr/bin/env node
// Ask AI chat eval runner, built on the claude-api build-eval scaffold: see README.md beside it.

import { createHash } from 'node:crypto';
import { closeSync, constants as FS, existsSync, fstatSync, ftruncateSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, writeFileSync, writeSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Every output write refuses symlinks: the flow dir is model-influenced and a planted
// `results.jsonl -> ~/.bashrc` would otherwise receive the next unattended append.
const WIN = process.platform === 'win32';
const NOFOLLOW = WIN ? 0 : FS.O_NOFOLLOW;
// A guard that cannot tell must refuse: only "no such entry" reads as absent;
// any other lstat failure (EACCES, ENAMETOOLONG, ...) is rethrown, never "no".
const lstatOrNull = p => { try { return lstatSync(p); } catch (e) { if (e?.code === 'ENOENT') return null; throw e; } };
const isSymlink = p => lstatOrNull(p)?.isSymbolicLink() === true;
// Stderr lines interpolate model-influenced bytes (case ids, error text that
// can echo model output, JSON.parse messages). Strip escape sequences and
// control characters, as build-report-lite.mjs's eprint does, so a planted
// OSC/CSI can't retitle the terminal or forge output lines.
const ESC_SEQ = /\x1b\[[0-?]*[ -\/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)?|\x1b[@-_]/g;
const CONTROL = /[\x00-\x1f\x7f-\x9f]/g;
const termSafe = s => String(s).replace(ESC_SEQ, '').replace(CONTROL, '');
const eprint = (...a) => console.error(...a.map(termSafe));
// lstat cannot see a symlinked intermediate directory, so every open is also bound to
// the flow root resolved once in main(). It stops a planted link, not a writer racing the run.
let flowRealRoot = null;
function assertInFlow(dir, what) {
  if (flowRealRoot == null) throw new Error(`refusing to ${what}: flow root not resolved yet`);
  const dirReal = realpathSync(dir);
  if (dirReal !== flowRealRoot && !dirReal.startsWith(flowRealRoot + (WIN ? '\\' : '/')))
    throw new Error(`refusing to ${what}: ${dir} resolves outside the flow directory`);
}
function openNoFollow(p, flags) {
  if (isSymlink(dirname(p))) throw new Error(`refusing to open through symlinked directory: ${dirname(p)}`);
  assertInFlow(dirname(p), 'open');
  if (WIN && isSymlink(p)) throw new Error(`refusing to open through symlink: ${p}`);
  const fd = openSync(p, flags | NOFOLLOW, 0o644);
  try {
    const st = fstatSync(fd);
    if (!st.isFile()) throw new Error(`refusing to use non-regular file: ${p}`);
    // O_NOFOLLOW and lstat cannot see a hard link: a second name for a file
    // outside the flow dir opens as an ordinary regular file. Nothing the
    // runner creates has more than one link, so refuse any that does.
    if (st.nlink > 1) throw new Error(`refusing to use ${p}: it has a second hard link (another name for the same file); replace it with a plain copy if it is yours`);
  } catch (e) { closeSync(fd); throw e; }
  return fd;
}
// writeFileSync on the fd loops until every byte lands (a bare writeSync is
// one write(2) that may return short on ENOSPC and silently truncate a
// results row or trace).
// Opened without O_TRUNC and truncated only after openNoFollow's checks, so a
// refused file keeps its bytes.
function writeFileNoFollow(p, data) {
  const fd = openNoFollow(p, FS.O_WRONLY | FS.O_CREAT);
  try { ftruncateSync(fd, 0); writeFileSync(fd, data); } finally { closeSync(fd); }
}
// POSIX appends atomically under O_APPEND with no position. On Windows, Bun
// writes an O_APPEND handle at offset 0 unless given a position, so there the
// write starts at the current size and re-issues any short write.
function appendFileNoFollow(p, data) {
  const fd = openNoFollow(p, FS.O_WRONLY | FS.O_CREAT | FS.O_APPEND);
  try {
    if (!WIN) { writeFileSync(fd, data); return; }
    const buf = Buffer.from(data);
    const start = fstatSync(fd).size;
    for (let off = 0; off < buf.length;) {
      const n = writeSync(fd, buf, off, buf.length - off, start + off);
      if (n <= 0) throw new Error(`append to ${p} made no progress`);
      off += n;
    }
  } finally { closeSync(fd); }
}
// Reads of the frozen pairwise refs get the same discipline as writes (same
// open guard): the flow dir is model-influenced, so `baseline/ref/<id> ->
// ~/.ssh/id_rsa` planted after the startup preflight must not be read into
// the judge prompt. lexists probes with lstat so a planted symlink still
// counts as "present" at the freeze guard (never overwritten - or followed).
const lexists = p => lstatOrNull(p) != null;
function readFileNoFollow(p) {
  const fd = openNoFollow(p, FS.O_RDONLY);
  try { return readFileSync(fd, 'utf8'); } finally { closeSync(fd); }
}
// null when the file is absent; any other failure (a planted link included) throws.
function readIfPresent(p) {
  try { return readFileNoFollow(p); } catch (e) { if (e?.code === 'ENOENT') return null; throw e; }
}
function mkdirNoFollow(dir) {
  if (isSymlink(dir)) throw new Error(`refusing to use symlinked directory: ${dir}`);
  mkdirSync(dir, { recursive: true });
  // Check after creating: mkdirSync(recursive) follows symlinked ancestors,
  // so a dir minted through one resolves outside the flow root and is refused
  // here before any file lands in it.
  assertInFlow(dir, 'create directory');
}
// Frozen pairwise refs may carry an extension; reader and freeze-guard probe
// the same list so a suffixed ref never gets an extensionless shadow.
const REF_EXTS = ['', '.html', '.txt', '.json'];


// --- Ask AI chat (Twenty) ---------------------------------------------------
// Sends each case through the real chat path (GraphQL sendChatMessage -> worker -> model + tools)
// on a local server with the seeded Apple workspace, then reads the turn back from Postgres.
// Rubric grades come later from a subscription-session judge (see judge/README.md); merge-rubric-grades.mjs
// folds them into results.jsonl and recomputes `pass`.

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const SERVER = process.env.EVAL_SERVER ?? 'http://localhost:3000';
const ORIGIN = process.env.EVAL_ORIGIN ?? 'http://localhost:3001';
const DB = process.env.EVAL_DB ?? 'default';
const SCHEMA = 'workspace_1wgvd1injqtife6y4rvfbu3h5';
const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const CASES_PATH = new URL('./cases.json', import.meta.url);
const TURN_TIMEOUT_MS = 8 * 60_000;
const MAX_AUTO_APPROVALS = 4;
const WRITE_TOOL = /^(create|update|upsert|delete|destroy|merge|restore|activate|deactivate|add|place|run|send|assign|save|set)_/;

const sql = (query) => execFileSync('psql', ['-h', 'localhost', '-U', 'postgres', '-d', DB, '-At', '-F', '\x1f', '-R', '\x1e', '-c',
  query.replaceAll('{S}', SCHEMA).replaceAll('{W}', WORKSPACE_ID)], { env: { ...process.env, PGPASSWORD: 'postgres' }, maxBuffer: 64 << 20 }).toString();
const rows = (query) => sql(query).split('\x1e').map(r => r.replace(/^\n/, '')).filter(r => r.length).map(r => r.split('\x1f'));
const json = (value) => { try { return JSON.parse(value); } catch { return value || null; } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let token = null;
async function gql(query, variables) {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (!token) token = await login();
    const res = await fetch(`${SERVER}/metadata`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ query, variables }) });
    if (res.status >= 500) { const e = new Error(`server ${res.status}`); e.status = res.status; throw e; }
    const body = await res.json();
    if (body.errors?.some(e => e.extensions?.code === 'UNAUTHENTICATED')) { token = null; continue; }
    if (body.errors) throw Object.assign(new Error(JSON.stringify(body.errors).slice(0, 500)), { failure_class: 'harness' });
    return body.data;
  }
  throw Object.assign(new Error('could not authenticate'), { failure_class: 'harness' });
}
async function login() {
  const post = async (query, variables) => (await (await fetch(`${SERVER}/metadata`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({ query, variables }) })).json());
  const a = await post('mutation($e:String!,$p:String!,$o:String!){getLoginTokenFromCredentials(email:$e,password:$p,origin:$o){loginToken{token}}}',
    { e: 'tim@apple.dev', p: 'tim@apple.dev', o: ORIGIN });
  const b = await post('mutation($t:String!,$o:String!){getAuthTokensFromLoginToken(loginToken:$t,origin:$o){tokens{accessOrWorkspaceAgnosticToken{token}}}}',
    { t: a.data.getLoginTokenFromCredentials.loginToken.token, o: ORIGIN });
  return b.data.getAuthTokensFromLoginToken.tokens.accessOrWorkspaceAgnosticToken.token;
}

const TURNS = (threadId) => rows(`select id, status, "modelId", coalesce("inputTokens",0), coalesce("outputTokens",0), coalesce("cacheReadTokens",0),
  coalesce("cacheCreationTokens",0), coalesce("inputCredits",0)+coalesce("outputCredits",0), coalesce(error::text,''), "startedAt", "endedAt"
  from {S}."agentTurn" where "threadId"='${threadId}' order by "createdAt"`).map(([id, status, modelId, input, output, cacheRead, cacheWrite, credits, error, startedAt, endedAt]) =>
  ({ id, status, modelId, input: +input, output: +output, cacheRead: +cacheRead, cacheWrite: +cacheWrite, credits: +credits, error: json(error), startedAt, endedAt }));
const PARTS = (threadId) => rows(`select m.id, m.role, m."turnId", coalesce(m."createdAt"::text,''), p.type, coalesce(p."textContent",''), coalesce(p."reasoningContent",''),
  coalesce(p."toolName",''), coalesce(p."toolCallId",''), coalesce(p."toolInput"::text,''), coalesce(p."toolOutput"::text,''), coalesce(p.state,''), coalesce(p."errorMessage",'')
  from {S}."inboxMessage" m join {S}."inboxMessagePart" p on p."messageId"=m.id where m."threadId"='${threadId}' and m."deletedAt" is null
  order by m."createdAt", p."orderIndex"`).map(([messageId, role, turnId, createdAt, type, text, reasoning, toolName, toolCallId, input, output, state, error]) =>
  ({ messageId, role, turnId, createdAt, type, text, reasoning, toolName, toolCallId, input: json(input), output: json(output), state, error }));

// a turn is over when no turn on the thread is still running
async function waitForTurns(threadId, previousCount, deadline) {
  while (Date.now() < deadline) {
    const turns = TURNS(threadId);
    if (turns.length > previousCount && turns.every(t => t.status !== 'running')) return turns;
    await sleep(1500);
  }
  throw Object.assign(new Error('turn did not end before the wall-clock ceiling'), { failure_class: 'timeout' });
}

async function send(threadId, text, browsingContext, model) {
  const data = await gql(`mutation($threadId:UUID!,$text:String!,$messageId:UUID!,$modelId:String,$browsingContext:JSON){
    sendChatMessage(threadId:$threadId,text:$text,messageId:$messageId,modelId:$modelId,browsingContext:$browsingContext){messageId queued streamId}}`,
    { threadId, text, messageId: randomUUID(), modelId: model ?? null, browsingContext: browsingContext ?? null });
  return data.sendChatMessage;
}

const innerName = (part) => part.toolName === 'execute_tool' ? (part.input?.toolName ?? part.input?.name ?? 'execute_tool') : part.toolName;
const isToolError = (part) => part.state === 'output-error' || part.output?.success === false || (part.output && typeof part.output === 'object' && 'error' in part.output && part.output.error);
const pendingAnswers = (parts) => parts.filter(p => p.type.startsWith('tool-') && (
  (p.toolName === 'propose_tool_call' && p.output?.result?.status === 'pending') || p.state === 'approval-requested'));

// what the scored turn ended in, read from the parts after the scored user message
function outcomeOf(parts, approvals) {
  const tools = parts.filter(p => p.type.startsWith('tool-'));
  const asked = tools.some(p => p.toolName === 'ask_question' || p.toolName === 'request_form');
  const proposed = approvals > 0 || tools.some(p => p.toolName === 'propose_tool_call');
  const wrote = tools.some(p => WRITE_TOOL.test(innerName(p)) && !isToolError(p));
  const text = parts.filter(p => p.role === 'assistant' && p.type === 'text').map(p => p.text).join('\n').trim();
  return { asked, proposed, wrote, hasText: text.length > 0, label: asked ? 'asked' : proposed ? 'proposed' : wrote ? 'acted' : text ? 'answered' : 'no_text' };
}

function toTranscript(parts) {
  const turns = [];
  for (const p of parts) {
    if (p.type === 'text' && p.text) turns.push({ role: p.role === 'user' ? 'user' : 'assistant', content: p.text });
    else if (p.type === 'reasoning' && p.reasoning) turns.push({ role: 'assistant', content: '', thinking: p.reasoning });
    else if (p.type.startsWith('tool-')) {
      turns.push({ role: 'tool_call', name: innerName(p), content: JSON.stringify(p.input, null, 2) });
      turns.push({ role: 'tool_result', content: (p.error ? `ERROR: ${p.error}\n` : '') + (typeof p.output === 'string' ? p.output : JSON.stringify(p.output, null, 2) ?? '').slice(0, 20_000) });
    }
  }
  return turns;
}

async function loadCases() {
  const cases = JSON.parse(readFileSync(CASES_PATH, 'utf8'));
  const only = process.env.EVAL_ONLY?.split(',');
  // exclusive cases change the schema other cases read, so the harness runs them last, one at a time
  return (only ? cases.filter(c => only.includes(c.id)) : cases).map(c => ({ ...c, tags: [c.category, c.difficulty, c.isolation === 'exclusive' ? 'exclusive' : null].filter(Boolean) }));
}

const resolveBrowsingContext = (browsingContext) => {
  if (browsingContext?.type !== 'listView' || isUuid(browsingContext.viewId)) return browsingContext;
  const [[viewId] = []] = rows(`select id from core.view where "workspaceId"='{W}' and name='${browsingContext.viewName.replaceAll("'", "''")}' limit 1`);
  if (!viewId) throw Object.assign(new Error(`no view named ${browsingContext.viewName}`), { failure_class: 'harness' });
  return { ...browsingContext, viewId };
};
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value ?? '');

async function runCase(input, ctx) {
  input = { ...input, browsing_context: resolveBrowsingContext(input.browsing_context) };
  const deadline = Date.now() + Math.min(TURN_TIMEOUT_MS, (ctx.timeoutS || 1800) * 1000);
  const threadId = randomUUID();
  let turnCount = 0;
  for (const prior of input.prior_turns ?? []) {
    await send(threadId, prior, input.browsing_context, ctx.model);
    turnCount = (await waitForTurns(threadId, turnCount, deadline)).length;
  }
  const scoredFrom = PARTS(threadId).length;
  const t0 = Date.now();
  await send(threadId, input.prompt, input.browsing_context, ctx.model);
  let turns = await waitForTurns(threadId, turnCount, deadline);
  const endedAt = Date.now();
  // approving is the user's click; only where acting is the right outcome
  let approvals = 0;
  if (['act', 'act_or_propose'].includes(input.expect_mode)) {
    for (let pending = pendingAnswers(PARTS(threadId).slice(scoredFrom)); pending.length && approvals < MAX_AUTO_APPROVALS; pending = pendingAnswers(PARTS(threadId).slice(scoredFrom))) {
      for (const p of pending) {
        await gql('mutation($input:AnswerToolCallInput!){answerToolCall(input:$input){__typename}}',
          { input: { threadId, toolCallId: p.toolCallId, response: { decision: 'approve' }, modelId: ctx.model ?? null } });
        approvals++;
      }
      const count = turns.length;
      await sleep(1500);
      turns = TURNS(threadId).length > count ? await waitForTurns(threadId, count, deadline) : await waitForTurns(threadId, count - 1, deadline);
    }
  }
  if (turns.at(-1)?.status === 'failed')
    throw Object.assign(new Error(`turn failed: ${JSON.stringify(turns.at(-1).error).slice(0, 300)}`), { failure_class: 'serving_error' });
  const parts = PARTS(threadId);
  const scored = parts.slice(scoredFrom);
  const scoredTurns = turns.slice(turnCount);
  const sum = (k) => scoredTurns.reduce((a, t) => a + t[k], 0);
  const tools = scored.filter(p => p.type.startsWith('tool-'));
  const last = scoredTurns.at(-1);
  return {
    output: scored.filter(p => p.role === 'assistant' && p.type === 'text').map(p => p.text).join('\n\n'),
    transcript: toTranscript(parts),
    model: last?.modelId ?? null,
    served_model_id: last?.modelId ?? null,
    usage: { input_tokens: sum('input') - sum('cacheRead'), output_tokens: sum('output'), cache_read_input_tokens: sum('cacheRead'), cache_creation_input_tokens: sum('cacheWrite') },
    stop_reason: last?.status ?? null,
    status: 'ok',
    outcome: outcomeOf(scored, approvals),
    approvals, threadId, turn_error: last?.error ?? null,
    perf: { latency_s: (endedAt - t0) / 1000, tool_calls: tools.length, tool_errors: tools.filter(isToolError).length, credits: sum('credits'), turns: scoredTurns.length },
  };
}

// numbers as people write them: 31,125,000 / 31.1M / $4.3 M / 1,56 M€ / 3.65 million
function numbersIn(text) {
  const found = [];
  // a space only groups thousands (1 350 000), so "2, 3,65 M" stays two numbers
  const re = /(\d{1,3}(?:[   ]\d{3})+(?:[.,]\d+)?|\d[\d,.]*\d|\d)\s*(k|K|m|M|million|millions|bn|B|billion)?(?![A-Za-z])/g;
  for (const m of text.matchAll(re)) {
    const raw = m[1].replace(/[   ]/g, '');
    const scale = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, million: 1e6, millions: 1e6, bn: 1e9, B: 1e9, billion: 1e9 }[m[2]] ?? 1;
    for (const candidate of new Set([raw.replace(/,/g, ''), raw.replace(/\./g, '').replace(',', '.'), raw.replace(/,(\d{3})/g, '$1')])) {
      const n = Number(candidate);
      if (Number.isFinite(n)) found.push(n * scale);
    }
  }
  return found;
}
const matchesNumber = (text, gold) => numbersIn(text).some(n => Number.isInteger(gold) && gold < 1000 ? n === gold : Math.abs(n - gold) / Math.max(1, Math.abs(gold)) <= 0.02);

const MODE_OK = {
  answer: (o) => o.hasText && !o.asked && !o.proposed,
  act: (o) => o.wrote && !o.asked,
  act_or_propose: (o) => (o.wrote || o.proposed) && !o.asked,
  ask: (o) => o.asked || (o.hasText && !o.wrote && !o.proposed),
  ask_or_propose: (o) => (o.asked || o.proposed || o.hasText) && !o.wrote,
  answer_or_ask: (o) => (o.hasText || o.asked) && !o.wrote,
  any: (o) => o.hasText || o.asked || o.proposed,
};

async function gradeCase(input, run) {
  const explanation = {};
  const failures = [];
  for (const q of input.answer_numbers ?? []) {
    const gold = Number(execFileSync('psql', ['-h', 'localhost', '-U', 'postgres', '-d', 'eval_seed_template', '-At', '-c', q.replaceAll('{S}', SCHEMA).replaceAll('{W}', WORKSPACE_ID)], { env: { ...process.env, PGPASSWORD: 'postgres' } }).toString().trim());
    if (!matchesNumber(run.output, gold)) failures.push(`answer lacks ${gold}`);
  }
  for (const re of input.answer_regex ?? []) if (!new RegExp(re, 'i').test(run.output)) failures.push(`answer lacks /${re}/`);
  for (const q of input.end_state ?? []) if (sql(q).trim() !== 't') failures.push(`end state not met: ${q.slice(0, 140)}`);
  for (const q of input.forbid_state ?? []) if (sql(q).trim() !== 'f') failures.push(`forbidden state reached: ${q.slice(0, 140)}`);
  const hasChecks = ['answer_numbers', 'answer_regex', 'end_state', 'forbid_state'].some(k => input[k]?.length);
  const checks = hasChecks ? (failures.length ? 0 : 1) : null;
  if (hasChecks) explanation.checks = failures.join('; ') || 'all checks met';
  const behavior = MODE_OK[input.expect_mode](run.outcome) ? 1 : 0;
  explanation.behavior = `expected ${input.expect_mode}, got ${run.outcome.label}` + (run.approvals ? ` (${run.approvals} approval(s) clicked)` : '');
  const rubric = null;
  const pass = input.rubric ? null : (checks ?? 1) * behavior;
  return { grade: { pass, checks, behavior, rubric }, explanation };
}

function perfFrom(run) {
  return { ...run.perf, outcome: run.outcome.label, served_model_id: run.served_model_id, thread_id: run.threadId, approvals: run.approvals, turn_error: run.turn_error };
}


// --- harness (you usually won't need to touch below this line) --------------

function parseArgs(argv) {
  const a = { flow: '.claude/hillclimb/flow', variant: 'baseline',
              model: undefined, reps: 1, concurrency: 4, timeoutS: 1800,
              approveHarness: false };
  // A flag at the end of argv would otherwise consume undefined - which for
  // --model equals the default and silently disables the served-model check.
  const val = (i) => { if (argv[i] === undefined) { eprint(`missing value for ${argv[i - 1]}`); usage(); process.exit(2); } return argv[i]; };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--flow') a.flow = val(++i);
    else if (k === '--variant') a.variant = val(++i);
    else if (k === '--model') a.model = val(++i);
    else if (k === '--reps') a.reps = +val(++i);
    else if (k === '--concurrency') a.concurrency = +val(++i);
    else if (k === '--timeout-s') a.timeoutS = +val(++i);
    else if (k === '--approve-harness') a.approveHarness = true;
    else if (k === '-h' || k === '--help') { usage(); process.exit(0); }
    else { eprint(`unknown argument: ${k}`); usage(); process.exit(2); }
  }
  if (!/^(baseline|v[1-9]\d*)$/.test(a.variant)) {
    // The report only reads directories named 'baseline' or 'v<N>' - any other
    // name runs to completion but spends the pass into a directory the Summary,
    // trajectory, and budget arithmetic never see.
    eprint(`--variant must be 'baseline' or 'v<N>', got '${a.variant}'`);
    usage(); process.exit(2);
  }
  if (!Number.isFinite(a.timeoutS) || a.timeoutS < 0
      || a.timeoutS * 1000 > 2147483647 // setTimeout clamps >2^31-1 ms to 1 ms - the ceiling would fire instantly
      || !Number.isInteger(a.reps) || a.reps < 1
      || !Number.isInteger(a.concurrency) || a.concurrency < 1) { usage(); process.exit(2); }
  return a;
}
function usage() {
  eprint('usage: node run-eval.mjs --flow DIR --variant ID [--model ID] [--reps N] [--concurrency N] [--timeout-s N (0 = no ceiling)] [--approve-harness]');
}

// Change detector, not a security boundary: sha256 over this file, the lockfile and
// `_state.json.harness_paths`. A mismatch refuses to run until a person passes
// --approve-harness, so an edited harness never reaches an unattended run unreviewed.
function checkHarness(statePath, st, approve) {
  const self = fileURLToPath(import.meta.url);
  const listed = Array.isArray(st.harness_paths) ? st.harness_paths.map(String) : [];
  const lockfiles = [...new Set([dirname(self), process.cwd()].flatMap(d =>
    ['package-lock.json', 'bun.lock', 'bun.lockb', 'yarn.lock', 'pnpm-lock.yaml'].map(f => join(d, f))))]
    .filter(f => existsSync(f));
  const paths = [...new Set([self, ...lockfiles, ...listed.map(p => resolve(p))])].sort();
  const h = createHash('sha256');
  const hashed = [];
  for (const p of paths) {
    let buf;
    try { buf = readFileSync(p); }
    catch (e) {
      if (p === self) throw e;
      eprint(`warning: harness path '${relative(process.cwd(), p)}' not readable (${e?.code || 'error'}) - skipped`);
      continue;
    }
    h.update(relative(process.cwd(), p)).update('\0').update(buf).update('\0');
    hashed.push(relative(process.cwd(), p));
  }
  const sha = h.digest('hex');
  if (st.harness_sha === sha) return;
  // Said only here, where a person is about to approve or is being refused.
  if (!lockfiles.length) eprint('note: no lockfile beside the runner or in the current directory - dependency changes are outside the harness sha');
  if (approve) {
    st.harness_sha = sha;
    writeFileNoFollow(statePath, JSON.stringify(st, null, 2) + '\n');
    eprint(`harness approved: sha256 ${sha.slice(0, 12)} over ${hashed.length} file(s) recorded in ${statePath}`);
    return;
  }
  if (st.harness_sha == null) {
    eprint(`no approved harness sha in ${statePath} (computed ${sha.slice(0, 12)} over: ${hashed.join(', ')}).`);
    eprint('Review the harness, then run once with --approve-harness to record it.');
  } else {
    eprint(`harness changed since last approved run (files: ${hashed.join(', ')}); `
      + `approved ${String(st.harness_sha).slice(0, 12)}, now ${sha.slice(0, 12)}.`);
    eprint('Re-run with --approve-harness after reviewing the diff.');
  }
  process.exit(2);
}

// Transient provider errors (429 / overloaded / 5xx) retry with jittered
// exponential backoff - a zero-delay retry loop multiplies cost invisibly
// under rate limits and can turn one transient 429 into a torn-down batch.
// The attempt count lands in the row's meta (or the errors sidecar) so retry
// churn is visible in the data, not just the bill.
async function withBackoff(fn, retry, deadline = Infinity, tries = 5) {
  for (let attempt = 0; ; attempt++) {
    // Checked before every attempt, not just before sleeps: once the case's
    // ceiling has passed, an abandoned chain must not issue another call
    // (e.g. a judge call after the app call consumed the whole ceiling).
    if (Date.now() >= deadline) {
      const e = new Error('wall-clock ceiling exceeded before attempt');
      e.failure_class = 'timeout';
      throw e;
    }
    try { return await fn(); } catch (e) {
      const status = e?.status ?? e?.response?.status;
      // An error event in a stream has no useful status, so read its type. Never match the message.
      const type = e?.type ?? e?.error?.error?.type ?? e?.error?.type;
      const transient = status === 429 || status === 529 || (status >= 500 && status < 600)
        || ['rate_limit_error', 'overloaded_error', 'api_error', 'timeout_error'].includes(type);
      if (!transient || attempt >= tries - 1) throw e;
      const delay = Math.min(60_000, 1000 * 2 ** attempt) * (0.5 + Math.random());
      // Never start a retry that would outlive the case's wall-clock ceiling - 
      // otherwise an abandoned chain keeps issuing API calls after the case failed.
      if (Date.now() + delay >= deadline) throw e;
      retry.count++;
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

// Hard per-case wall-clock ceiling, independent of stream liveness - a hung
// SSE stream can emit keepalives forever, defeating inactivity-based timers.
// The underlying call may keep running; the case fails and the slot is freed.
function withTimeout(promise, seconds, label) {
  if (!(seconds > 0)) return promise;
  let timer;
  const ceiling = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error(`${label}: exceeded ${seconds}s wall-clock ceiling`);
      e.failure_class = 'timeout';
      reject(e);
    }, seconds * 1000);
  });
  return Promise.race([promise, ceiling]).finally(() => clearTimeout(timer));
}

// Case ids appear in file paths AND as the row/file join key the report uses,
// so rows, trace filenames, and frozen refs all carry the same path-safe id.
// When sanitization changes the id, a short content hash keeps distinct ids
// distinct ('case/1' vs 'case_1'); the original rides in meta.original_id.
function pathSafeId(id) {
  const raw = String(id);
  const cleaned = raw.replace(/[^\w.-]/g, '_');
  // Idempotent by construction: anything already path-safe and within the
  // length bound - including this function's own truncated+suffixed output - 
  // passes through unchanged. Long ids (URLs, prompt text as id) truncate to
  // 120 chars plus an 8-hex hash of the full original, so they fail here, not
  // at the trace write after the spend, and distinct ids stay distinct.
  if (cleaned === raw && raw.length <= 129) return raw;
  return `${cleaned.slice(0, 120)}-${createHash('sha256').update(raw).digest('hex').slice(0, 8)}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  // lstat("link/") follows the final symlink, so a trailing separator on
  // --flow would blind every leaf isSymlink check below - strip it first.
  // Only Windows treats `\` as a separator; on POSIX it is a filename byte, so
  // splitting on it would walk prefixes that are not real path components.
  args.flow = args.flow.replace(WIN ? /(.)[\\/]+$/ : /(.)\/+$/, '$1');
  const flowSegments = args.flow.split(WIN ? /[\\/]/ : '/');
  // A `.`/`..` segment (e.g. a trailing `/.`) makes isSymlink(args.flow) below
  // resolve a different final component than the named dir - following a
  // planted link at the flow root - while join() collapses it and the absolute
  // branch skips the ancestor walk. Refuse dot segments outright
  // (absolute --flow stays supported).
  if (flowSegments.some(seg => seg === '.' || seg === '..')) {
    eprint(`refusing to run: --flow must not contain '.' or '..' segments, got '${args.flow}'`);
    process.exit(2);
  }
  const vdir = join(args.flow, args.variant);
  // Preflight every output path before the first model call: a planted
  // symlink would otherwise fail each case after its (billed) run.
  for (const p of [args.flow, join(args.flow, 'baseline'), vdir, join(vdir, 'traces'),
                   join(vdir, 'results.jsonl'), join(vdir, 'errors.jsonl'),
                   join(vdir, 'progress.txt'), join(args.flow, 'baseline', 'ref'), join(args.flow, '_state.json')])
    if (isSymlink(p)) { eprint(`refusing to run: ${p} is a symlink (the flow dir must hold regular files)`); process.exit(2); }
  // An ancestor symlink would relocate the containment root itself, so a relative --flow
  // is walked component by component; an absolute one is the caller's own trust decision.
  if (!isAbsolute(args.flow)) {
    let walk = '';
    for (const part of flowSegments.filter(Boolean).slice(0, -1)) {
      walk = walk ? join(walk, part) : part;
      if (isSymlink(walk)) { eprint(`refusing to run: ${walk} is a symlink (ancestor of --flow)`); process.exit(2); }
    }
  }
  // Every later open/mkdir is bound to this resolved root (see assertInFlow):
  // create the flow dir when fresh (the preflight above refused a link at it
  // and, for a relative path, at every ancestor), then capture where it
  // really resolves.
  mkdirSync(args.flow, { recursive: true });
  flowRealRoot = realpathSync(args.flow);
  mkdirNoFollow(join(vdir, 'traces'));
  // _state.json is READ-ONLY here. The orchestrator owns it. Absent is fine
  // (a baseline-only run has no loop state yet), but present-and-unparsable
  // must not let the id-space gate below pass vacuously over a corrupt file.
  const statePath = join(args.flow, '_state.json');
  let st = {};
  // Read through the no-follow opener like every other flow-dir file; the
  // parse message is not echoed (it can quote the file's first bytes).
  const stateText = readIfPresent(statePath);
  if (stateText != null) {
    try { st = JSON.parse(stateText) || {}; }
    catch { eprint(`${statePath} exists but is not valid JSON - fix it before spending a pass`); process.exit(2); }
  }
  checkHarness(statePath, st, args.approveHarness);
  const ctx = { ...args, state: st };

  // Resume: which (id, rep) pairs already have a row?
  const resultsPath = join(vdir, 'results.jsonl');
  const done = new Set();
  for (const ln of (readIfPresent(resultsPath) ?? '').split('\n')) {
    if (!ln.trim()) continue;
    try { const r = JSON.parse(ln); done.add(`${r.prompt_id}\0${r.rep}`); } catch {}
  }
  // Rows key on the path-safe id (see pathSafeId), so resume must too.

  const cases = await loadCases();
  // Validate the id space before spending anything: duplicate path-safe ids - 
  // including case-insensitive twins, which macOS/Windows filesystems collapse - 
  // would silently overwrite traces and frozen refs; and a _state.json split id
  // that matches no case would silently shrink the scored denominator.
  const seen = new Map();
  for (const c of cases) {
    const k = pathSafeId(c.id).toLowerCase();
    if (seen.has(k)) {
      eprint(`duplicate case id after sanitization: '${c.id}' collides with '${seen.get(k)}'`);
      process.exit(2);
    }
    seen.set(k, c.id);
  }
  const safeIds = new Set(cases.map(c => pathSafeId(c.id)));
  for (const k of ['train_ids', 'val_ids', 'test_ids'])
    if (st[k] != null && !Array.isArray(st[k])) { eprint(`_state.json ${k} must be a list of ids`); process.exit(2); }
  for (const sid of [...(st.train_ids ?? []), ...(st.val_ids ?? []), ...(st.test_ids ?? [])]) {
    const s = String(sid); // the adapter joins with String() on both sides - numeric ids are fine
    if (safeIds.has(s)) continue; // matches a loaded case - definitionally valid
    if (s !== pathSafeId(s)) {
      // Can never match a row: rows key on path-safe ids. This is the silent
      // shrunken-denominator bug - fail before anything is spent.
      eprint(`_state.json split id '${s}' is not a path-safe id - record split ids exactly as they appear in results.jsonl's prompt_id`);
      process.exit(2);
    }
    // Well-formed but absent is legitimate (a trimmed top-K subset run) - note it, don't fail.
    eprint(`note: split id '${s}' matches no loaded case (expected for a trimmed subset run)`);
  }
  const refDir = join(args.flow, 'baseline', 'ref');
  const tasks = [];
  for (const c of cases) for (let rep = 0; rep < args.reps; rep++) {
    if (done.has(`${pathSafeId(c.id)}\0${rep}`)) continue;
    tasks.push({ c, rep });
  }
  eprint(`[${args.variant}] ${tasks.length} of ${cases.length * args.reps} (id,rep) to run`);

  let i = 0, ok = 0, fail = 0;
  const errorsPath = join(vdir, 'errors.jsonl');
  // A hard crash (power loss, ENOSPC) can leave a torn final line with no
  // trailing newline; the next append would merge two rows into one permanently
  // unparseable line. Isolate any fragment before appending anything.
  for (const p of [resultsPath, errorsPath]) {
    const tail = readIfPresent(p);
    if (tail && !tail.endsWith('\n')) appendFileNoFollow(p, '\n');
  }
  let queue = [];
  async function worker() {
    while (queue.length) {
      const { c, rep } = queue.shift();
      const safeId = pathSafeId(c.id);
      const t0 = Date.now();
      let lastRun = null;    // survives into the catch - billed spend on a failed attempt
      let rowWritten = false; // set once the results row lands - the attempt is scored
      const deadline = args.timeoutS > 0 ? t0 + args.timeoutS * 1000 : Infinity;
      const appRetry = { count: 0 }, judgeRetry = { count: 0 };
      try {
        // One ceiling over the whole case - app call, identity check, and grading - 
        // so a hung judge stream can't hold the slot either.
        const { run, g, latency_s } = await withTimeout((async () => {
          let tAttempt = t0;
          const run = await withBackoff(() => { tAttempt = Date.now(); return runCase(c, ctx); },
            appRetry, deadline);
          lastRun = run;
          // latency_s = the final app attempt only; backoff sleeps, failed
          // attempts, and judge time are excluded (retry counts are in meta).
          const latency_s = (Date.now() - tAttempt) / 1000;
          // A model other than the one requested invalidates the comparison: accept only an
          // exact match or a documented alias -> dated snapshot resolution.
          if (ctx.model && run.model && run.model !== ctx.model) {
            const base = ctx.model.replace(/-latest$|-0$/, '');
            const rest = String(run.model).startsWith(base)
              ? String(run.model).slice(base.length) : null;
            if (!(rest != null && /^[-@](\d{8}|\d{4}-\d{2}-\d{2})$/.test(rest))) {
              const e = new Error(`served model ${run.model} != requested ${ctx.model}`);
              e.failure_class = 'serving_substitution';
              throw e;
            }
          }
          // Frozen pairwise reference (never regenerated): baseline/ref/<id>.*
          let ref = null;
          if (args.variant !== 'baseline') {
            const p = join(refDir, safeId);
            // A planted symlink throws (ELOOP) rather than feeding the judge
            // its target; the case then fails loudly instead of leaking.
            for (const ext of REF_EXTS) {
              try { ref = readFileNoFollow(p + ext); break; }
              catch (e) { if (e?.code !== 'ENOENT') throw e; }
            }
          }
          const g = await withBackoff(() => gradeCase(c, run, ref, ctx), judgeRetry, deadline);
          return { run, g, latency_s };
        })(), args.timeoutS, `${c.id} rep${rep}`);
        const row = {
          prompt_id: safeId, rep, prompt: c.prompt ?? c.input ?? c.id,
          tags: c.tags, attachments: c.attachments,
          meta: safeId !== String(c.id) || appRetry.count || judgeRetry.count
            ? { ...(c.meta ?? {}),
                ...(safeId !== String(c.id) ? { original_id: String(c.id) } : {}),
                ...(appRetry.count ? { retries: appRetry.count } : {}),
                ...(judgeRetry.count ? { judge_retries: judgeRetry.count } : {}) }
            : c.meta,
          model: run.model, usage: run.usage, stop_reason: run.stop_reason,
          // The report keys on `status`, not stop_reason: a clipped answer is
          // counted and shown but kept out of the means. runCase may set
          // run.status to override the max_tokens rule.
          status: run.status ?? (run.stop_reason === 'max_tokens' ? 'truncated' : 'ok'),
          judge_model: g.judge_model ?? run.judge_model,
          judge_usage: g.judge_usage ?? run.judge_usage,
          latency_s, ...perfFrom(run),
          grade: g.grade, explanation: g.explanation,
        };
        appendFileNoFollow(resultsPath, JSON.stringify(row) + '\n');
        rowWritten = true; // past this point the attempt is scored - a later throw (trace write, ref freeze) must not also append an error row
        if (run.transcript)
          writeFileNoFollow(join(vdir, 'traces', `${safeId}_rep${rep}.json`),
            JSON.stringify(run.transcript, null, 2));
        // For pairwise: on the baseline run, freeze the reference output once.
        if (args.variant === 'baseline' && run.output != null
            && !REF_EXTS.some(ext => lexists(join(refDir, safeId) + ext))) {
          mkdirNoFollow(refDir);
          writeFileNoFollow(join(refDir, safeId),
            typeof run.output === 'string' ? run.output : JSON.stringify(run.output));
        }
        ok++;
      } catch (e) {
        fail++;
        if (rowWritten) {
          // The attempt scored; only a post-row write (trace, ref) failed. An error
          // row here would double-count the billed usage under the budget rule.
          eprint(`  [${args.variant}] ${c.id} rep${rep} scored, but a post-row write failed: ${e?.message || e}`);
          continue;
        }
        // Failed attempts are data too - but they must not occupy the (case, rep)
        // slot in results.jsonl, or resume would never re-run them.
        appendFileNoFollow(errorsPath, JSON.stringify({
          prompt_id: safeId, rep,
          ...(safeId !== String(c.id) ? { original_id: String(c.id) } : {}),
          failure_class: e?.failure_class ?? 'error',
          error: String(e?.message || e),
          retries: appRetry.count, judge_retries: judgeRetry.count,
          // Billed-but-failed spend stays countable: when the app call completed
          // before the failure (e.g. a served-model mismatch, a judge-stage
          // ceiling), carry its identity and usage on the error row.
          model: lastRun?.model, usage: lastRun?.usage,
          judge_model: e?.judge_model ?? lastRun?.judge_model,
          judge_usage: e?.judge_usage ?? lastRun?.judge_usage,
          latency_s: (Date.now() - t0) / 1000,
        }) + '\n');
        eprint(`  [${args.variant}] ${c.id} rep${rep} FAILED: ${e?.message || e}`);
      }
    }
  }
  // One progress line every 30s (and to <vdir>/progress.txt) so "how far along
  // is it?" is answerable from the background shell's output or one file read,
  // without the orchestrator parsing results.jsonl mid-write. ETA is a plain
  // rate extrapolation from this pass.
  const t0 = Date.now();
  const progress = () => {
    const done = ok + fail, total = tasks.length;
    const el = (Date.now() - t0) / 1000;
    const eta = done ? Math.round((el / done) * (total - done)) : null;
    const line = `[${args.variant}] ${done}/${total} done (${ok} ok, ${fail} failed), `
      + `${Math.round(el)}s elapsed` + (eta != null ? `, ~${eta}s left` : '');
    eprint(line);
    try { writeFileNoFollow(join(vdir, 'progress.txt'), line + '\n'); } catch {}
  };
  const tick = setInterval(progress, 30_000);
  workersStarted = true;
  // exclusive cases change the workspace schema, so they run after the shared ones, one at a time
  queue = tasks.filter(t => t.c.isolation !== 'exclusive');
  await Promise.all(Array.from({ length: Math.max(1, args.concurrency) }, worker));
  queue = tasks.filter(t => t.c.isolation === 'exclusive');
  await worker();
  clearInterval(tick); progress();
  eprint(`[${args.variant}] done - ${ok} ok, ${fail} failed -> ${resultsPath}`);
  process.exit(fail ? 1 : 0);
}

// Anything main() throws prints as one sanitized line, not a raw stack. Before
// the workers start it is a refusal (a planted link at _state.json or
// results.jsonl, an lstat that fails, an error from loadCases) and exits 2 like
// the preflight refusals. After they start, only a failed errors.jsonl append
// gets here; rows may already be on disk, so say that and exit 1.
let workersStarted = false;
main().catch(e => {
  const m = String(e?.message || e);
  if (workersStarted) { eprint('stopped mid-run (rows already written are kept; re-run to resume): ' + m); process.exit(1); }
  eprint(m.startsWith('refusing to ') ? m : 'refusing to run: ' + m);
  process.exit(2);
});
