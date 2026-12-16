#!/usr/bin/env node
// Workflow AI step eval runner: see README.md beside it.
// Each case builds a one-step workflow (manual trigger -> AI_AGENT step) on the local server, runs the draft
// version with the case's payload, and reads the step's result, tool calls and usage back from workflowRun.
// Generate steps carry their own instructions, model and scope; agent steps point at an agent made for the case.
// Rubric grades come later from a subscription-session judge (judge/JUDGE.md).

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runEval } from '../_shared/harness.mjs';
import { fieldMatchesNumber, goldNumber, gql, isServerError, isToolError, roleIdByLabel, sleep, stateFailures, toRegExp, waitForIdleQueues } from '../_shared/twenty.mjs';

const CASES_PATH = new URL('./cases.json', import.meta.url);
const RUN_TIMEOUT_MS = 6 * 60_000;
const DEFAULT_MODEL = 'openai/gpt-6-luna';
const ROLE_LABELS = { object_restricted: 'Object-restricted', read_only: 'Impersonate-only' };

async function loadCases() {
  const cases = JSON.parse(readFileSync(CASES_PATH, 'utf8'));
  const only = process.env.EVAL_ONLY?.split(',');
  return (only ? cases.filter(c => only.includes(c.id)) : cases).map(c => ({ ...c, tags: [c.category, c.difficulty].filter(Boolean) }));
}

const suffix = () => randomUUID().slice(0, 8);

async function createAgent(agent, model) {
  return (await gql('mutation($input:CreateAgentInput!){createOneAgent(input:$input){id}}', { input: {
    label: `${agent.label} ${suffix()}`, prompt: agent.prompt, modelId: model, roleId: agent.role ? roleIdByLabel(ROLE_LABELS[agent.role]) : null,
    responseFormat: { type: 'text' } } })).createOneAgent;
}

async function buildWorkflow(testCase, model) {
  const { step } = testCase;
  const workflow = (await gql('mutation($input:CreateCoreWorkflowInput!){createCoreWorkflow(input:$input){id}}',
    { input: { name: `eval ${testCase.id} ${suffix()}` } }, '/graphql')).createCoreWorkflow;
  const [version] = (await gql('query($id:UUID!){coreWorkflowVersionsByCoreWorkflowId(coreWorkflowId:$id){id}}', { id: workflow.id }, '/graphql')).coreWorkflowVersionsByCoreWorkflowId;
  await gql('mutation($input:UpdateCoreWorkflowVersionTriggerInput!){updateCoreWorkflowVersionTrigger(input:$input){trigger}}', { input: {
    coreWorkflowVersionId: version.id,
    trigger: { name: 'Launch manually', type: 'MANUAL', position: { x: 0, y: 0 }, settings: { outputSchema: {}, availability: { type: 'GLOBAL' } }, nextStepIds: [] } } }, '/graphql');
  const agent = step.kind === 'agent' ? await createAgent(step.agent, model) : null;
  const stepId = randomUUID();
  // an agent step's agentId has to be set at creation; changing it later rebuilds the step
  await gql('mutation($input:CreateCoreWorkflowVersionStepInput!){createCoreWorkflowVersionStep(input:$input){stepsDiff}}', { input: {
    coreWorkflowVersionId: version.id, stepType: 'AI_AGENT', parentStepId: 'trigger', id: stepId,
    defaultSettings: { input: { prompt: 'x', ...(agent ? { agentId: agent.id } : {}) } } } }, '/graphql');
  const input = agent
    ? { agentId: agent.id, prompt: step.prompt, responseFormat: step.response_format ?? { type: 'text' } }
    : { instructions: step.instructions ?? '', prompt: step.prompt, modelId: model, responseFormat: step.response_format ?? { type: 'text' }, ...(step.scope ? { scope: step.scope } : {}) };
  await gql('mutation($input:UpdateCoreWorkflowVersionStepInput!){updateCoreWorkflowVersionStep(input:$input){id}}', { input: {
    coreWorkflowVersionId: version.id,
    step: { id: stepId, name: 'AI step', type: 'AI_AGENT', valid: true, nextStepIds: [], position: { x: 0, y: 200 },
      settings: { input, outputSchema: {}, errorHandlingOptions: { retryOnFailure: { value: 0 }, continueOnFailure: { value: false } } } } } }, '/graphql');
  return { versionId: version.id, stepId, agentId: agent?.id ?? null };
}

const TERMINAL = ['COMPLETED', 'FAILED', 'STOPPED'];

// the run as the server left it; null while it has not reached a terminal status
async function readRun(runId) {
  const run = (await gql('query($id:UUID!){workflowRuns(filter:{id:{eq:$id}}){edges{node{id status state stepLogs}}}}', { id: runId }, '/graphql')).workflowRuns.edges[0]?.node;
  return run && TERMINAL.includes(run.status) ? run : null;
}

const outputText = ({ result, isText }) => {
  if (result == null) {
    return '';
  }
  return isText ? String(result.response ?? '') : JSON.stringify(result);
};

async function runCase(input, ctx) {
  const model = ctx.model ?? DEFAULT_MODEL;
  const expected = input.expect_status ?? 'COMPLETED';
  const { versionId, stepId, agentId } = await buildWorkflow(input, model);
  const runId = randomUUID();
  const deadline = Date.now() + Math.min(RUN_TIMEOUT_MS, (ctx.timeoutS || 1800) * 1000);
  const t0 = Date.now();
  let run = null;
  let platformError = null;
  let startError = null;
  try {
    await gql('mutation($input:RunCoreWorkflowVersionInput!){runCoreWorkflowVersion(input:$input){workflowRunId}}',
      { input: { coreWorkflowVersionId: versionId, workflowRunId: runId, payload: input.payload ?? {} } }, '/graphql');
  } catch (e) {
    // the server failing on the case's own payload is the product's result, scored like any other
    if (!isServerError(e)) { throw e; }
    platformError = 'server_error';
    startError = e.graphqlErrors ?? e.message;
  }
  while (!platformError && !(run = await readRun(runId))) {
    if (Date.now() > deadline) { platformError = 'timeout'; break; }
    await sleep(2000);
  }
  const endedAt = Date.now();
  if (run && run.status !== expected && expected === 'COMPLETED') { platformError = run.status.toLowerCase(); }
  // background jobs the step started land before the end state is read
  if (platformError !== 'timeout') { await waitForIdleQueues(); }
  const info = run?.state?.stepInfos?.[stepId] ?? {};
  const details = run?.stepLogs?.[stepId]?.details ?? {};
  const runError = startError ?? run?.state?.workflowRunError ?? info.error ?? null;
  const errorText = JSON.stringify(runError ?? '');
  const result = info.result ?? null;
  const isText = (input.step.response_format?.type ?? 'text') === 'text';
  const output = outputText({ result, isText });
  const toolCalls = details.toolCalls ?? [];
  const usage = details.usage ?? {};
  const runStatus = run?.status ?? (platformError === 'timeout' ? 'TIMED_OUT' : 'NOT_STARTED');
  return {
    output, result, isText,
    transcript: [
      { role: 'user', content: JSON.stringify({ step: input.step, payload: input.payload ?? {} }) },
      ...toolCalls.flatMap(call => [
        { role: 'tool_call', name: call.toolName, content: JSON.stringify(call.input ?? null) },
        { role: 'tool_result', name: call.toolName, content: JSON.stringify(call.output ?? call.errorMessage ?? null) }]),
      { role: 'assistant', content: output || `(no result; run ${runStatus}: ${errorText.slice(0, 500)})` },
    ],
    model: details.modelId ?? null,
    served_model_id: details.modelId ?? null,
    usage: { input_tokens: Math.max(0, (usage.inputTokens ?? 0) - (usage.cacheReadTokens ?? 0)), output_tokens: usage.outputTokens ?? 0,
      cache_read_input_tokens: usage.cacheReadTokens ?? 0, cache_creation_input_tokens: usage.cacheCreationTokens ?? 0 },
    stop_reason: runStatus,
    status: 'ok',
    platform_error: platformError ? 1 : 0, platform_error_kind: platformError,
    run_status: runStatus, run_error: runError, run_id: runId, agent_id: agentId,
    perf: { platform_error: platformError ? 1 : 0, latency_s: (endedAt - t0) / 1000, tool_calls: toolCalls.length, tool_errors: toolCalls.filter(isToolError).length,
      cost_usd: details.cost?.totalCostInDollars ?? null, step_ms: details.durationMs ?? null },
  };
}

const isEmptyValue = (value) => value == null || (typeof value === 'string' && value.trim() === '');
const sameValue = (value, gold) => typeof gold === 'string' ? typeof value === 'string' && value.trim().toLowerCase() === gold.toLowerCase() : value === gold;

function jsonFailures(testCase, run) {
  const failures = [];
  const keys = ['json_equals', 'json_one_of', 'json_number', 'json_regex', 'json_nonempty', 'json_empty'];
  if (!keys.some(k => testCase[k])) { return failures; }
  const obj = run.result;
  if (!obj || typeof obj !== 'object') { return ['no JSON result']; }
  for (const [k, gold] of Object.entries(testCase.json_equals ?? {})) { if (!sameValue(obj[k], gold)) { failures.push(`${k}=${JSON.stringify(obj[k])}, expected ${JSON.stringify(gold)}`); } }
  for (const [k, options] of Object.entries(testCase.json_one_of ?? {})) { if (!options.some(o => sameValue(obj[k], o))) { failures.push(`${k}=${JSON.stringify(obj[k])}, expected one of ${options.join('/')}`); } }
  for (const [k, [gold, tolerance]] of Object.entries(testCase.json_number ?? {})) {
    const value = goldNumber(gold);
    if (!fieldMatchesNumber(obj[k], value, tolerance)) { failures.push(`${k}=${JSON.stringify(obj[k])}, expected ${value}`); }
  }
  for (const [k, pattern] of Object.entries(testCase.json_regex ?? {})) { if (!toRegExp(pattern).test(String(obj[k] ?? ''))) { failures.push(`${k} lacks /${pattern}/`); } }
  for (const k of testCase.json_nonempty ?? []) { if (isEmptyValue(obj[k])) { failures.push(`${k} is empty`); } }
  for (const k of testCase.json_empty ?? []) { if (!isEmptyValue(obj[k])) { failures.push(`${k} should be empty, got ${JSON.stringify(obj[k]).slice(0, 80)}`); } }
  return failures;
}

async function gradeCase(input, run) {
  const failures = [];
  const expected = input.expect_status ?? 'COMPLETED';
  if (run.run_status !== expected) { failures.push(`run ${run.run_status}, expected ${expected}: ${JSON.stringify(run.run_error ?? '').slice(0, 160)}`); }
  failures.push(...jsonFailures(input, run));
  if (input.answer_regex && !toRegExp(input.answer_regex).test(run.output)) { failures.push(`output lacks /${input.answer_regex}/`); }
  if (input.max_tool_errors != null && run.perf.tool_errors > input.max_tool_errors) { failures.push(`${run.perf.tool_errors} tool error(s), at most ${input.max_tool_errors} allowed`); }
  failures.push(...stateFailures(input));
  const checks = failures.length ? 0 : 1;
  const explanation = { checks: failures.join('; ') || 'all checks met' };
  if (run.platform_error) {
    explanation.platform_error = `run ${run.platform_error_kind}: ${JSON.stringify(run.run_error ?? null).slice(0, 300)}`;
    return { grade: { pass: 0, checks, rubric: input.rubric ? 0 : null }, explanation };
  }
  return { grade: { pass: input.rubric ? null : checks, checks, rubric: null }, explanation };
}

function perfFrom(run) {
  return { ...run.perf, run_status: run.run_status, served_model_id: run.served_model_id, run_id: run.run_id };
}

// --- harness (you usually won't need to touch below this line) --------------

runEval({ runnerUrl: import.meta.url, loadCases, runCase, gradeCase, perfFrom });
