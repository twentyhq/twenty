#!/usr/bin/env node
// Workflow-building eval runner: see README.md beside it.
// The Ask AI chat builds a workflow from the case's request (the same chat path as ask-ai-chat). The runner then finds
// the workflow the turn created or edited, checks its trigger and steps, fires it the way the product would (a real
// record write for a record event, runCoreWorkflowVersion with a payload for a schedule, manual run or webhook) and
// grades the runs and the database end state. A draft that a record event must fire is activated by the runner first,
// so the case tests what the workflow does once on; whether the agent activated it is a separate check.

import { readFileSync } from 'node:fs';
import { chatPerfFrom, gradeChatCase, runChatCase } from '../_shared/chat.mjs';
import { runEval } from '../_shared/harness.mjs';
import { ADMIN_USER, gql, harnessError, isServerError, rows, sleep, sql, stateFailures, waitForIdleQueues } from '../_shared/twenty.mjs';

const CASES_PATH = new URL('./cases.json', import.meta.url);
const TERMINAL = ['COMPLETED', 'FAILED', 'STOPPED'];
const EVENT_SETTLE_MS = 3000;

async function loadCases() {
  const cases = JSON.parse(readFileSync(CASES_PATH, 'utf8'));
  const only = process.env.EVAL_ONLY?.split(',');
  return (only ? cases.filter(c => only.includes(c.id)) : cases).map(c => ({ ...c, tags: [c.category, c.difficulty].filter(Boolean) }));
}

const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const capitalize = (name) => name.charAt(0).toUpperCase() + name.slice(1);

const workflowIds = () => new Set(rows(`select id from core.workflow where "workspaceId"='{W}'`).map(([id]) => id));

// the workflow the case is about: the one it names, else the newest one the turn created
function findWorkflow(input, before) {
  if (input.workflow_name) {
    const [[id] = []] = rows(`select id from core.workflow where "workspaceId"='{W}' and name=${quote(input.workflow_name)} limit 1`);
    return id ?? null;
  }
  const created = rows(`select id from core.workflow where "workspaceId"='{W}' order by "createdAt" desc`).map(([id]) => id).filter(id => !before.has(id));
  return created[0] ?? null;
}

// the version that runs: the active one, else the newest draft
function readVersion(workflowId) {
  const [row] = rows(`select id, status, triggers::text, steps::text from core."workflowVersion"
    where "coreWorkflowId"='${workflowId}' and status in ('ACTIVE','DRAFT') order by (status='ACTIVE') desc, "updatedAt" desc limit 1`);
  if (!row) { return null; }
  const [id, status, triggers, steps] = row;
  return { id, status, trigger: JSON.parse(triggers)?.[0] ?? null, steps: JSON.parse(steps) ?? [] };
}

function structureFailures(expected, version) {
  if (!expected) { return []; }
  if (!version) { return ['no workflow was built']; }
  const failures = [];
  if (expected.trigger_type && version.trigger?.type !== expected.trigger_type) {
    failures.push(`trigger is ${version.trigger?.type ?? 'missing'}, expected ${expected.trigger_type}`);
  }
  const eventName = version.trigger?.settings?.eventName;
  if (expected.event_name && !new RegExp(`^(${expected.event_name})$`).test(eventName ?? '')) {
    failures.push(`trigger event is ${eventName ?? 'missing'}, expected ${expected.event_name}`);
  }
  const stepTypes = version.steps.map(step => step.type);
  for (const type of expected.step_types ?? []) {
    const alternatives = type.split('|');
    if (!alternatives.some(alternative => stepTypes.includes(alternative))) { failures.push(`no ${type} step (has ${stepTypes.join(', ') || 'none'})`); }
  }
  const definition = JSON.stringify([version.trigger, version.steps]);
  for (const text of expected.contains ?? []) {
    if (!new RegExp(text, 'i').test(definition)) { failures.push(`its trigger and steps never mention /${text}/`); }
  }
  if (expected.active === true && version.status !== 'ACTIVE') { failures.push(`left as ${version.status}, the request asked for it to run`); }
  if (expected.active === false && version.status === 'ACTIVE') { failures.push('activated, though it cannot work yet'); }
  return failures;
}

const fill = (text, fired) => text.replaceAll('{FIRED_AT}', fired.at ?? 'now()').replaceAll('{WORKFLOW_ID}', fired.workflowId ?? '00000000-0000-0000-0000-000000000000').replace(/\{FIRED_(\d+)\}/g, (_, index) => fired.ids[Number(index)] ?? '00000000-0000-0000-0000-000000000000');

const fillDeep = (value, fired) => typeof value === 'string' ? fill(value, fired)
  : Array.isArray(value) ? value.map(item => fillDeep(item, fired))
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillDeep(item, fired)])) : value;

// the record write that fires a trigger is the case's setup, written by an admin so field permissions never block it;
// its failing is a harness error, never the agent's result
async function writeRecord(query, variables) {
  try { return await gql(query, variables, '/graphql', { as: ADMIN_USER }); }
  catch (error) { throw harnessError(`firing record write failed: ${error.message}`); }
}

async function fire(events, version, fired) {
  for (const template of events) {
    const event = fillDeep(template, fired);
    if (event.create) {
      const object = event.create;
      const data = await writeRecord(`mutation($data:${capitalize(object)}CreateInput!){create${capitalize(object)}(data:$data){id}}`, { data: event.data });
      fired.ids.push(data[`create${capitalize(object)}`].id);
    } else if (event.update) {
      const object = event.update;
      await writeRecord(`mutation($id:UUID!,$data:${capitalize(object)}UpdateInput!){update${capitalize(object)}(id:$id,data:$data){id}}`, { id: event.id, data: event.data });
      fired.ids.push(event.id);
    } else if (event.run) {
      const { workflowRunId } = (await gql('mutation($input:RunCoreWorkflowVersionInput!){runCoreWorkflowVersion(input:$input){workflowRunId}}',
        { input: { coreWorkflowVersionId: version.id, payload: event.run.payload ?? {} } }, '/graphql')).runCoreWorkflowVersion;
      fired.ids.push(workflowRunId);
    }
    // a record event reaches the trigger listener in the server process before its job is queued, so give it time to
    // queue before the drain; one event at a time keeps runs and end states attributable
    await sleep(EVENT_SETTLE_MS);
    await waitForIdleQueues();
  }
}

const readRuns = (workflowId, since) => rows(`select id, status, coalesce(state::text,'{}') from {S}."workflowRun"
  where "coreWorkflowId"='${workflowId}' and "createdAt" >= ${since} and "deletedAt" is null order by "createdAt"`)
  .map(([id, status, state]) => ({ id, status, state: JSON.parse(state) }));

const runErrors = (run) => [run.state?.workflowRunError, ...Object.entries(run.state?.stepInfos ?? {})
  .filter(([, info]) => info?.status === 'FAILED').map(([stepId, info]) => `${stepId}: ${typeof info.error === 'string' ? info.error : JSON.stringify(info.error)}`)]
  .filter(Boolean).map(error => String(error).slice(0, 300));

async function runCase(input, ctx) {
  const before = workflowIds();
  const chat = await runChatCase(input, ctx);
  const workflowId = chat.platform_error ? null : findWorkflow(input, before);
  const builtVersion = workflowId ? readVersion(workflowId) : null;
  const exercise = { workflowId, builtStatus: builtVersion?.status ?? null, activatedByHarness: false, fireError: null, runs: [], fired: { ids: [], at: null, workflowId } };
  const events = input.fire ?? [];
  let version = builtVersion;
  if (version && events.length) {
    const needsActive = events.some(event => event.create || event.update);
    try {
      if (needsActive && version.status !== 'ACTIVE') {
        await gql('mutation($id:UUID!){activateCoreWorkflowVersion(coreWorkflowVersionId:$id)}', { id: version.id }, '/graphql');
        exercise.activatedByHarness = true;
        version = readVersion(workflowId);
      }
      [[exercise.fired.at]] = rows(`select quote_literal(now()::text)`);
      await fire(events, version, exercise.fired);
    } catch (e) {
      // the server refusing to activate or run what the agent built is the agent's result
      if (!isServerError(e) && !e.graphqlErrors) { throw e; }
      exercise.fireError = JSON.stringify(e.graphqlErrors ?? e.message).slice(0, 500);
    }
    if (exercise.fired.at) { exercise.runs = readRuns(workflowId, exercise.fired.at); }
  }
  return {
    ...chat,
    workflow: { ...exercise, trigger: builtVersion?.trigger ?? null, steps: builtVersion?.steps ?? [] },
    transcript: [...chat.transcript, { role: 'user', content: `[harness] workflow ${workflowId ?? 'not found'}; built ${builtVersion?.status ?? '-'}${exercise.activatedByHarness ? ', activated by the harness' : ''}; fired ${events.length} event(s); runs: ${exercise.runs.map(run => `${run.status}${runErrors(run).length ? ` (${runErrors(run).join('; ')})` : ''}`).join(', ') || 'none'}${exercise.fireError ? `; fire error: ${exercise.fireError}` : ''}` }],
  };
}

async function gradeCase(input, run) {
  const chatGrade = await gradeChatCase({ ...input, end_state: [], forbid_state: [] }, run);
  const { grade, explanation } = chatGrade;
  if (run.platform_error) { return chatGrade; }
  const { workflow } = run;
  const failures = structureFailures(input.structure, workflow.workflowId ? { status: workflow.builtStatus, trigger: workflow.trigger, steps: workflow.steps } : null);
  if (input.fire?.length && !workflow.workflowId && !input.structure) { failures.push('no workflow was built'); }
  if (input.fire?.length && workflow.workflowId) {
    if (workflow.fireError) { failures.push(`could not ${workflow.activatedByHarness ? 'run' : 'activate or run'} it: ${workflow.fireError}`); }
    const notDone = workflow.runs.filter(run => !TERMINAL.includes(run.status) && !input.allow_pending_runs);
    const failed = workflow.runs.filter(run => run.status !== 'COMPLETED' && TERMINAL.includes(run.status));
    if (failed.length) { failures.push(`${failed.length} run(s) ${[...new Set(failed.map(run => run.status))].join('/')}: ${failed.flatMap(runErrors).join('; ') || 'no error recorded'}`); }
    if (notDone.length) { failures.push(`${notDone.length} run(s) still ${notDone.map(run => run.status).join('/')}`); }
    if (input.min_runs && workflow.runs.length < input.min_runs) { failures.push(`${workflow.runs.length} run(s), expected at least ${input.min_runs}`); }
    if (input.max_runs !== undefined && workflow.runs.length > input.max_runs) { failures.push(`${workflow.runs.length} run(s), expected at most ${input.max_runs}`); }
    failures.push(...stateFailures({
      end_state: (input.end_state ?? []).map(query => fill(query, workflow.fired)),
      forbid_state: (input.forbid_state ?? []).map(query => fill(query, workflow.fired)),
    }));
  } else if (!input.fire?.length) {
    failures.push(...stateFailures(input));
  }
  const hasChecks = Boolean(input.structure || input.fire?.length || input.end_state?.length || input.forbid_state?.length);
  const checks = hasChecks ? Number(failures.length === 0) : null;
  if (hasChecks) { explanation.checks = failures.join('; ') || 'all checks met'; }
  const pass = input.rubric ? null : (checks ?? 1) * grade.behavior;
  return { grade: { ...grade, checks, pass }, explanation };
}

function perfFrom(run) {
  return { ...chatPerfFrom(run), workflow_status: run.workflow?.builtStatus ?? null, activated_by_harness: run.workflow?.activatedByHarness ?? false,
    runs: run.workflow?.runs?.map(r => r.status) ?? [] };
}

runEval({ runnerUrl: import.meta.url, loadCases, runCase, gradeCase, perfFrom });
