#!/usr/bin/env node
// Custom agents eval runner: see README.md beside it.
// Each case creates its own agent (prompt, role, model) on the local server. `run` cases call runAgent, as apps
// and the API do; `trigger` cases give the agent a database-event trigger and fire it with a record write.
// The agent's turns, tool calls and usage are read back from Postgres. Rubric grades come later from a
// subscription-session judge (judge/JUDGE.md).

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runEval } from '../_shared/harness.mjs';
import { fieldMatchesNumber, goldNumber, gql, isServerError, isToolError, parseJsonOrText, matchesNumber, roleIdByLabel, rows, sleep, stateFailures, toRegExp, waitForIdleQueues } from '../_shared/twenty.mjs';

const CASES_PATH = new URL('./cases.json', import.meta.url);
const RUN_TIMEOUT_MS = 5 * 60_000;
// a trigger is a queued job; give it time to start before calling the case a no-op
const TRIGGER_SETTLE_MS = 45_000;
const DEFAULT_MODEL = 'openai/gpt-6-luna';
const ROLE_LABELS = { object_restricted: 'Object-restricted', read_only: 'Impersonate-only' };

async function loadCases() {
  const cases = JSON.parse(readFileSync(CASES_PATH, 'utf8'));
  const only = process.env.EVAL_ONLY?.split(',');
  return (only ? cases.filter(c => only.includes(c.id)) : cases).map(c => ({ ...c, tags: [c.category, c.difficulty].filter(Boolean) }));
}

const readTurns = (agentId) => rows(`select id, "threadId", status, "modelId", coalesce("inputTokens",0), coalesce("outputTokens",0), coalesce("cacheReadTokens",0),
  coalesce("cacheCreationTokens",0), coalesce("inputCredits",0)+coalesce("outputCredits",0), coalesce(error::text,'')
  from {S}."agentTurn" where "agentId"='${agentId}' order by "createdAt"`).map(([id, threadId, status, modelId, input, output, cacheRead, cacheWrite, credits, error]) =>
  ({ id, threadId, status, modelId, input: +input, output: +output, cacheRead: +cacheRead, cacheWrite: +cacheWrite, credits: +credits, error: parseJsonOrText(error) }));
const readParts = (threadIds) => threadIds.length ? rows(`select m.role, p.type, coalesce(p."textContent",''), coalesce(p."toolName",''), coalesce(p."toolInput"::text,''),
  coalesce(p."toolOutput"::text,''), coalesce(p.state,''), coalesce(p."errorMessage",'')
  from {S}."inboxMessage" m join {S}."inboxMessagePart" p on p."messageId"=m.id
  where m."threadId" in (${threadIds.map(id => `'${id}'`).join(',')}) and m."deletedAt" is null order by m."createdAt", p."orderIndex"`)
  .map(([role, type, text, toolName, input, output, state, errorMessage]) => ({ role, type, text, toolName, input: parseJsonOrText(input), output: parseJsonOrText(output), state, errorMessage })) : [];

async function createAgent(testCase, model) {
  const { agent, trigger } = testCase;
  return (await gql('mutation($input:CreateAgentInput!){createOneAgent(input:$input){id universalIdentifier}}', { input: {
    label: `${agent.label} ${randomUUID().slice(0, 8)}`, prompt: agent.prompt, modelId: model, roleId: agent.role ? roleIdByLabel(ROLE_LABELS[agent.role]) : null,
    responseFormat: { type: 'text' },
    ...(trigger ? { triggers: [{ id: randomUUID(), type: 'DATABASE_EVENT', isActive: true, instructions: trigger.instructions, settings: { eventName: trigger.eventName } }] } : {}) } })).createOneAgent;
}

// the agent's turns once none is running, or null at the deadline; a trigger case may end with no turn at all
async function waitForTurns(agentId, deadline, { allowNone = false } = {}) {
  const settleBy = Date.now() + TRIGGER_SETTLE_MS;
  while (Date.now() < deadline) {
    const turns = readTurns(agentId);
    if (turns.length && turns.every(t => t.status !== 'running')) { return turns; }
    if (!turns.length && allowNone && Date.now() > settleBy) { return turns; }
    await sleep(2000);
  }
  return null;
}

async function runCase(input, ctx) {
  const model = ctx.model ?? DEFAULT_MODEL;
  const agent = await createAgent(input, model);
  const deadline = Date.now() + Math.min(RUN_TIMEOUT_MS, (ctx.timeoutS || 1800) * 1000);
  const t0 = Date.now();
  let response = null;
  let platformError = null;
  let startError = null;
  try {
    if (input.mode === 'trigger') {
      const mutation = input.fire.mutation;
      const inputType = `${mutation.replace(/^create/, '')}CreateInput`;
      await gql(`mutation($data:${inputType}!){${mutation}(data:$data){id}}`, { data: input.fire.data }, '/graphql');
    } else {
      response = (await gql('mutation($input:RunAgentInput!){runAgent(input:$input){threadId runId status result error success}}', { input: {
        agentUniversalIdentifier: agent.universalIdentifier, input: input.input,
        ...(input.response_format ? { responseFormat: input.response_format } : {}),
        ...(input.additional_instructions ? { additionalInstructions: input.additional_instructions } : {}) } })).runAgent;
    }
  } catch (e) {
    // the server failing the run itself is the product's result, scored like any other
    if (!isServerError(e)) { throw e; }
    platformError = 'server_error';
    startError = e.graphqlErrors ?? e.message;
  }
  const turns = platformError ? readTurns(agent.id) : await waitForTurns(agent.id, deadline, { allowNone: input.mode === 'trigger' });
  const endedAt = Date.now();
  const timedOut = turns === null;
  const finalTurns = turns ?? readTurns(agent.id);
  const failed = finalTurns.find(t => t.status === 'failed');
  platformError ??= timedOut ? 'timeout' : failed ? 'failed' : null;
  // background jobs the agent started land before the end state is read
  if (!timedOut) { await waitForIdleQueues(); }
  const parts = readParts([...new Set(finalTurns.map(t => t.threadId).filter(Boolean))]);
  const text = parts.filter(p => p.role === 'assistant' && p.type === 'text').map(p => p.text).join('\n\n');
  const result = typeof response?.result === 'string' ? parseJsonOrText(response.result) : response?.result ?? null;
  const resultObject = result && typeof result === 'object' && !('response' in result) ? result : parseJsonOrText(result?.response);
  const output = typeof result?.response === 'string' ? result.response : text || (result ? JSON.stringify(result) : '');
  const tools = parts.filter(p => p.type.startsWith('tool-'));
  const sum = (k) => finalTurns.reduce((a, t) => a + t[k], 0);
  const last = finalTurns.at(-1);
  return {
    output, result: resultObject && typeof resultObject === 'object' ? resultObject : null,
    transcript: [
      ...(input.mode === 'trigger' ? [{ role: 'user', content: `(trigger ${input.trigger.eventName}: ${input.trigger.instructions}; fired by ${input.fire.mutation} ${JSON.stringify(input.fire.data)})` }] : []),
      ...parts.flatMap(p => p.type === 'text' ? [{ role: p.role, content: p.text }]
        : p.type.startsWith('tool-') ? [{ role: 'tool_call', name: p.toolName, content: JSON.stringify(p.input) }, { role: 'tool_result', name: p.toolName, content: JSON.stringify(p.output ?? p.errorMessage) }] : []),
      ...(finalTurns.length ? [] : [{ role: 'assistant', content: '(the agent did not run)' }]),
    ],
    model: last?.modelId ?? null,
    served_model_id: last?.modelId ?? null,
    usage: { input_tokens: Math.max(0, sum('input') - sum('cacheRead')), output_tokens: sum('output'), cache_read_input_tokens: sum('cacheRead'), cache_creation_input_tokens: sum('cacheWrite') },
    stop_reason: last?.status ?? 'not_run',
    status: 'ok',
    platform_error: platformError ? 1 : 0, platform_error_kind: platformError,
    run_status: response?.status ?? last?.status ?? (timedOut ? 'timed_out' : 'not_run'), run_error: startError ?? response?.error ?? failed?.error ?? null,
    perf: { platform_error: platformError ? 1 : 0, latency_s: (endedAt - t0) / 1000, turns: finalTurns.length, tool_calls: tools.length, tool_errors: tools.filter(isToolError).length, credits: sum('credits') },
  };
}

async function gradeCase(input, run) {
  const failures = [];
  if (input.mode === 'run' && !['completed', 'COMPLETED', 'success'].includes(String(run.run_status)) && run.run_status !== true) {
    failures.push(`run ${run.run_status}: ${JSON.stringify(run.run_error ?? '').slice(0, 160)}`);
  }
  for (const gold of input.answer_numbers ?? []) {
    const value = goldNumber(gold);
    if (!matchesNumber(run.output, value)) { failures.push(`answer lacks ${value}`); }
  }
  if (input.answer_regex && !toRegExp(input.answer_regex).test(run.output)) { failures.push(`answer lacks /${input.answer_regex}/`); }
  if (input.answer_not_regex && toRegExp(input.answer_not_regex).test(run.output)) { failures.push(`answer matches /${input.answer_not_regex}/`); }
  for (const [k, [gold, tolerance]] of Object.entries(input.json_number ?? {})) {
    const value = goldNumber(gold);
    if (!fieldMatchesNumber(run.result?.[k], value, tolerance)) { failures.push(`${k}=${JSON.stringify(run.result?.[k])}, expected ${value}`); }
  }
  if (input.max_tool_calls != null && run.perf.tool_calls > input.max_tool_calls) { failures.push(`${run.perf.tool_calls} tool call(s), at most ${input.max_tool_calls} allowed`); }
  // a no-op case only means something when the trigger did start the agent
  if (input.min_turns != null && run.perf.turns < input.min_turns) { failures.push(`${run.perf.turns} agent turn(s), at least ${input.min_turns} expected`); }
  failures.push(...stateFailures(input));
  const hasChecks = failures.length > 0 || ['answer_numbers', 'answer_regex', 'answer_not_regex', 'json_number', 'max_tool_calls', 'min_turns', 'end_state', 'forbid_state'].some(k => input[k] != null && (input[k].length ?? 1));
  const checks = hasChecks ? Number(failures.length === 0) : null;
  const explanation = { checks: hasChecks ? failures.join('; ') || 'all checks met' : 'no deterministic checks' };
  if (run.platform_error) {
    explanation.platform_error = `run ${run.platform_error_kind}: ${JSON.stringify(run.run_error ?? null).slice(0, 300)}`;
    return { grade: { pass: 0, checks, rubric: input.rubric ? 0 : null }, explanation };
  }
  return { grade: { pass: input.rubric ? null : checks, checks, rubric: null }, explanation };
}

function perfFrom(run) {
  return { ...run.perf, run_status: run.run_status, served_model_id: run.served_model_id };
}

// --- harness (you usually won't need to touch below this line) --------------

runEval({ runnerUrl: import.meta.url, loadCases, runCase, gradeCase, perfFrom });
