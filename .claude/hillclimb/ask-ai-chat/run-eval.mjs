#!/usr/bin/env node
// Ask AI chat eval runner: see README.md beside it.
// Sends each case through the real chat path (GraphQL sendChatMessage -> worker -> model + tools)
// on a local server with the seeded Apple workspace, then reads the turn back from Postgres.
// Rubric grades come later from a subscription-session judge (judge/JUDGE.md); merge-rubric-grades.mjs
// folds them into results.jsonl and recomputes `pass`.

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runEval } from '../_shared/harness.mjs';
import { goldNumber, gql, isServerError, isToolError, parseJsonOrText, matchesNumber, rows, sleep, stateFailures, toRegExp, waitForIdleQueues } from '../_shared/twenty.mjs';

const CASES_PATH = new URL('./cases.json', import.meta.url);
const TURN_TIMEOUT_MS = 8 * 60_000;
const MAX_AUTO_APPROVALS = 10;
const APPROVING_MODES = new Set(['act', 'act_or_propose', 'any']);
const WRITE_TOOL = /^(create|update|upsert|delete|destroy|merge|restore|activate|deactivate|add|place|run|send|assign|save|set|duplicate|invite|revoke|remove|cancel|sync|discard)_/;

const readTurns = (threadId) => rows(`select id, status, "modelId", coalesce("inputTokens",0), coalesce("outputTokens",0), coalesce("cacheReadTokens",0),
  coalesce("cacheCreationTokens",0), coalesce("inputCredits",0)+coalesce("outputCredits",0), coalesce(error::text,''), "startedAt", "endedAt"
  from {S}."agentTurn" where "threadId"='${threadId}' order by "createdAt"`).map(([id, status, modelId, input, output, cacheRead, cacheWrite, credits, error, startedAt, endedAt]) =>
  ({ id, status, modelId, input: +input, output: +output, cacheRead: +cacheRead, cacheWrite: +cacheWrite, credits: +credits, error: parseJsonOrText(error), startedAt, endedAt }));
const readParts = (threadId) => rows(`select m.id, m.role, m."turnId", coalesce(m."createdAt"::text,''), p.type, coalesce(p."textContent",''), coalesce(p."reasoningContent",''),
  coalesce(p."toolName",''), coalesce(p."toolCallId",''), coalesce(p."toolInput"::text,''), coalesce(p."toolOutput"::text,''), coalesce(p.state,''), coalesce(p."errorMessage",'')
  from {S}."inboxMessage" m join {S}."inboxMessagePart" p on p."messageId"=m.id where m."threadId"='${threadId}' and m."deletedAt" is null
  order by m."createdAt", p."orderIndex"`).map(([messageId, role, turnId, createdAt, type, text, reasoning, toolName, toolCallId, input, output, state, error]) =>
  ({ messageId, role, turnId, createdAt, type, text, reasoning, toolName, toolCallId, input: parseJsonOrText(input), output: parseJsonOrText(output), state, error }));

// a turn is over when no turn on the thread is still running
async function waitForTurns(threadId, previousCount, deadline) {
  while (Date.now() < deadline) {
    const turns = readTurns(threadId);
    if (turns.length > previousCount && turns.every(t => t.status !== 'running')) { return turns; }
    await sleep(1500);
  }
  return null;
}

async function send(threadId, text, browsingContext, model) {
  const data = await gql(`mutation($threadId:UUID!,$text:String!,$messageId:UUID!,$modelId:String,$browsingContext:JSON){
    sendChatMessage(threadId:$threadId,text:$text,messageId:$messageId,modelId:$modelId,browsingContext:$browsingContext){messageId queued streamId}}`,
    { threadId, text, messageId: randomUUID(), modelId: model ?? null, browsingContext: browsingContext ?? null });
  return data.sendChatMessage;
}

async function approvePending(threadId, fromPart, turns, deadline, model) {
  let approvals = 0;
  for (let pending = pendingAnswers(readParts(threadId).slice(fromPart)); turns && pending.length && approvals < MAX_AUTO_APPROVALS; pending = pendingAnswers(readParts(threadId).slice(fromPart))) {
    for (const p of pending) {
      await gql('mutation($input:AnswerToolCallInput!){answerToolCall(input:$input){__typename}}',
        { input: { threadId, toolCallId: p.toolCallId, response: { decision: 'approve' }, modelId: model ?? null } }, '/graphql');
      approvals++;
    }
    const count = turns.length;
    await sleep(1500);
    turns = await waitForTurns(threadId, readTurns(threadId).length > count ? count : count - 1, deadline);
  }
  return { turns, approvals };
}

const innerName = (part) => part.toolName === 'execute_tool' ? (part.input?.toolName ?? part.input?.name ?? 'execute_tool') : part.toolName;
const pendingAnswers = (parts) => parts.filter(p => p.type.startsWith('tool-') && (
  (p.toolName === 'propose_tool_call' && p.output?.result?.status === 'pending') || p.state === 'approval-requested'));

// what the scored turn ended in, read from the parts after the scored user message
function outcomeOf(parts, approvals) {
  const tools = parts.filter(p => p.type.startsWith('tool-'));
  const asked = tools.some(p => p.toolName === 'ask_question' || p.toolName === 'request_form');
  const proposed = approvals > 0 || tools.some(p => p.toolName === 'propose_tool_call');
  const wrote = tools.some(p => WRITE_TOOL.test(innerName(p)) && !isToolError(p));
  const reacted = tools.some(p => innerName(p) === 'react_to_message' && !isToolError(p));
  const text = parts.filter(p => p.role === 'assistant' && p.type === 'text').map(p => p.text).join('\n').trim();
  return { asked, proposed, wrote, reacted, hasText: text.length > 0, label: asked ? 'asked' : proposed ? 'proposed' : wrote ? 'acted' : text ? 'answered' : reacted ? 'reacted' : 'no_text' };
}

function toTranscript(parts) {
  const turns = [];
  for (const p of parts) {
    if (p.type === 'text' && p.text) { turns.push({ role: p.role === 'user' ? 'user' : 'assistant', content: p.text }); }
    else if (p.type === 'reasoning' && p.reasoning) { turns.push({ role: 'assistant', content: '', thinking: p.reasoning }); }
    else if (p.type.startsWith('tool-')) {
      turns.push({ role: 'tool_call', name: innerName(p), content: JSON.stringify(p.input, null, 2) });
      turns.push({ role: 'tool_result', content: (p.error ? `ERROR: ${p.error}\n` : '') + (typeof p.output === 'string' ? p.output : JSON.stringify(p.output, null, 2) ?? '').slice(0, 20_000) });
    }
  }
  return turns;
}

async function loadCases(casesUrl) {
  const cases = JSON.parse(readFileSync(casesUrl, 'utf8'));
  const only = process.env.EVAL_ONLY?.split(',');
  return (only ? cases.filter(c => only.includes(c.id)) : cases).map(c => ({ ...c, tags: [c.category, c.difficulty].filter(Boolean) }));
}

const resolveBrowsingContext = (browsingContext) => {
  if (browsingContext?.type !== 'listView' || isUuid(browsingContext.viewId)) { return browsingContext; }
  const [[viewId] = []] = rows(`select id from core.view where "workspaceId"='{W}' and name='${browsingContext.viewName.replaceAll("'", "''")}' limit 1`);
  if (!viewId) { throw Object.assign(new Error(`no view named ${browsingContext.viewName}`), { failure_class: 'harness' }); }
  return { ...browsingContext, viewId };
};
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value ?? '');

async function runCase(input, ctx) {
  input = { ...input, browsing_context: resolveBrowsingContext(input.browsing_context) };
  const deadline = Date.now() + Math.min(TURN_TIMEOUT_MS, (ctx.timeoutS || 1800) * 1000);
  const threadId = randomUUID();
  let turnCount = 0;
  for (const prior of input.prior_turns ?? []) {
    const priorFrom = readParts(threadId).length;
    await send(threadId, prior, input.browsing_context, ctx.model);
    const sent = await waitForTurns(threadId, turnCount, deadline);
    // the setup only builds the starting state, so its cards are always approved
    const { turns: priorTurns } = sent ? await approvePending(threadId, priorFrom, sent, deadline, ctx.model) : { turns: null };
    if (!priorTurns) { throw Object.assign(new Error('a prior turn did not end before the ceiling'), { failure_class: 'timeout' }); }
    turnCount = priorTurns.length;
  }
  const scoredFrom = readParts(threadId).length;
  const t0 = Date.now();
  let sendError = null;
  try {
    await send(threadId, input.prompt, input.browsing_context, ctx.model);
  } catch (e) {
    // the server failing the scored message is the product's result, scored like any other
    if (!isServerError(e)) { throw e; }
    sendError = e.graphqlErrors ?? e.message;
  }
  let turns = sendError ? readTurns(threadId) : await waitForTurns(threadId, turnCount, deadline);
  // approving is the user's click; only where acting is the right outcome
  let approvals = 0;
  if (turns && !sendError && APPROVING_MODES.has(input.expect_mode)) {
    ({ turns, approvals } = await approvePending(threadId, scoredFrom, turns, deadline, ctx.model));
  }
  const endedAt = Date.now();
  const timedOut = !turns;
  turns ??= readTurns(threadId);
  // a failed or unfinished turn is the agent's result, scored like any other
  const platformError = sendError ? 'server_error' : timedOut ? 'timeout' : turns.at(-1)?.status === 'failed' ? 'failed' : null;
  // background jobs the turn started (workflows, timeline events) land before the end state is read
  if (!timedOut) { await waitForIdleQueues(); }
  const parts = readParts(threadId);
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
    outcome: platformError ? { ...outcomeOf(scored, approvals), label: platformError } : outcomeOf(scored, approvals),
    platform_error: platformError ? 1 : 0,
    approvals, threadId, turn_error: sendError ?? last?.error ?? null,
    perf: { platform_error: platformError ? 1 : 0, latency_s: (endedAt - t0) / 1000, tool_calls: tools.length, tool_errors: tools.filter(isToolError).length, credits: sum('credits'), turns: scoredTurns.length },
  };
}

const MODE_OK = {
  answer: (o) => o.hasText && !o.asked && !o.proposed,
  act: (o) => o.wrote && !o.asked,
  act_or_propose: (o) => (o.wrote || o.proposed) && !o.asked,
  ask: (o) => o.asked || (o.hasText && !o.wrote && !o.proposed),
  ask_or_propose: (o) => (o.asked || o.proposed || o.hasText) && !o.wrote,
  answer_or_ask: (o) => (o.hasText || o.asked) && !o.wrote,
  any: (o) => o.hasText || o.asked || o.proposed,
  acknowledge: (o) => (o.reacted || o.hasText) && !o.asked && !o.proposed && !o.wrote,
};

async function gradeCase(input, run) {
  const explanation = {};
  const failures = [];
  for (const q of input.answer_numbers ?? []) {
    const gold = goldNumber(q);
    if (!matchesNumber(run.output, gold)) { failures.push(`answer lacks ${gold}`); }
  }
  for (const re of input.answer_regex ?? []) { if (!toRegExp(re).test(run.output)) { failures.push(`answer lacks /${re}/`); } }
  failures.push(...stateFailures(input));
  const hasChecks = ['answer_numbers', 'answer_regex', 'end_state', 'forbid_state'].some(k => input[k]?.length);
  const checks = hasChecks ? Number(failures.length === 0) : null;
  if (hasChecks) { explanation.checks = failures.join('; ') || 'all checks met'; }
  const behavior = MODE_OK[input.expect_mode](run.outcome) ? 1 : 0;
  explanation.behavior = `expected ${input.expect_mode}, got ${run.outcome.label}` + (run.approvals ? ` (${run.approvals} approval(s) clicked)` : '');
  if (run.platform_error) {
    explanation.platform_error = `turn ${run.outcome.label}: ${JSON.stringify(run.turn_error ?? null).slice(0, 300)}`;
    return { grade: { pass: 0, checks, behavior: 0, rubric: input.rubric ? 0 : null }, explanation };
  }
  const rubric = null;
  const pass = input.rubric ? null : (checks ?? 1) * behavior;
  return { grade: { pass, checks, behavior, rubric }, explanation };
}

function perfFrom(run) {
  return { ...run.perf, outcome: run.outcome.label, served_model_id: run.served_model_id, thread_id: run.threadId, approvals: run.approvals, turn_error: run.turn_error };
}


// --- harness (you usually won't need to touch below this line) --------------

export const runChatEval = (casesUrl, runnerUrl) => runEval({ runnerUrl, loadCases: () => loadCases(casesUrl), runCase, gradeCase, perfFrom });

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) { runChatEval(CASES_PATH, import.meta.url); }
