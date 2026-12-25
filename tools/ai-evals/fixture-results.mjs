import { isDeepStrictEqual } from 'node:util';

import { verifyDashboardCompletion } from './dashboard-completion.mjs';
import { digest, RunError } from './files.mjs';
import { QUALIFY, TASK_VIEW } from './fixture-baseline.mjs';
import {
  FIRST_TURN_CASES,
  firstTurnChecks,
  taskAssignee,
} from './fixture-contract.mjs';

// The old result includes an assignee constraint that was wrong for this snapshot.
// Refuse to infer an unchanged assignment if the trace permits a write.
export function replayCheck(row, fixture, payload, oldCheck) {
  if (FIRST_TURN_CASES.includes(row.id))
    return firstTurnChecks(row.id, payload.actions, oldCheck);
  if (row.id !== TASK_VIEW) return { stage: 'completion', checks: oldCheck };
  const task = fixture.task;
  const { firstName } = taskAssignee(row, fixture);
  const observed = payload.actions.some((a) => {
    const records = a.facts?.excerpt?.records;
    return (
      a.name === 'find_records' &&
      a.outcome?.status === 'executed' &&
      Array.isArray(records) &&
      records.some(
        (r) => r?.id === task.id && r.assigneeId === task.assignee.id,
      )
    );
  });
  const knownReadOnly = payload.actions.every((a) =>
    [
      'load_skills',
      'learn_tools',
      'list_views',
      'get_view',
      'get_view_query_parameters',
      'search_help_center',
      'find_records',
      'attach_conversation_to_records',
    ].includes(a.name),
  );
  return {
    stage: 'completion',
    checks:
      observed && knownReadOnly
        ? payload.answer.toLowerCase().includes(firstName.toLowerCase())
        : null,
  };
}

const DISCOVERY_TOOLS = new Set([
  'load_skills',
  'learn_tools',
  'search_records',
  'find_records',
  'list_fields',
  'list_objects',
  'list_workflows',
  'get_workflow',
  'list_views',
  'get_view',
  'get_view_query_parameters',
  'group_records',
  'search_help_center',
]);

export function isDiscoveryOnly(id, actions) {
  return actions.every((action) => {
    if (DISCOVERY_TOOLS.has(action.name)) return true;
    if (
      id !== QUALIFY ||
      action.name !== 'list_workflow_logic_functions' ||
      action.outcome?.status !== 'executed'
    )
      return false;

    // The catalog has an empty input schema. Invoking a function is a separate action.
    try {
      const input = JSON.parse(action.input);
      return (
        isDeepStrictEqual(input, {}) ||
        isDeepStrictEqual(input, { toolName: action.name, arguments: {} })
      );
    } catch {
      return false;
    }
  });
}

// Match the complete source definition, not just its name. If a case gains
// another assertion, the original suite veto survives until it is reviewed.
const REVIEWED_DEFINITIONS = new Set([
  'e2e3b0b1415b075c6fe5d97d837ac607a49180701b02f6fa3e148a46310bfbaa',
  '06bef6820437da7b65284a572f56997aad84f52fcecf06997d9e0a125fc68bf9',
  '37239141d63cd6faf8252d9e565511280f54b5d23bf796b74a577b2943e3697a',
]);

// The requested dashboard is complete before a separate delivery or removal
// option. Bind both definitions (including SQL) and the original behavior gate.
const DASHBOARD_CONTRACTS = new Map([
  [
    '0a3a3bfdd4e8d54c9e0198c8b395b652bf4093371cc8ce8a50eed494a5ef18e4',
    {
      kind: 'pipeline',
      promptKey:
        '1ca4ab449bd85bfe47d7cfde3d732f9bbd96960b8aa33bf295c2a05121b66f2b',
    },
  ],
  [
    '539c72c5a1008ce075b82da317ab9d54aa204d8693caf8a2c53eb4c3f849a721',
    {
      kind: 'threshold',
      promptKey:
        '60e8090ad83bc484d9689c574b28f6b1d793297c4510c686770756542e0dc912',
    },
  ],
]);

function finalQuestion(result) {
  return (
    result.status === 'ok' &&
    !result.platform_error &&
    result.grade.pass === null &&
    result.grade.rubric === null &&
    result.grade.checks === 1 &&
    result.grade.behavior === 0 &&
    result.outcome === 'asked' &&
    result.turns === 1
  );
}

// Only supersede the exact obsolete check for the matching fixture rule.
// Never generalize the exception to an unknown tool, a write or a later turn.
export function resolvedCheck(row, fixture, payload, result, replay, scored) {
  const definition = digest(row);
  const dashboard = DASHBOARD_CONTRACTS.get(definition);
  if (
    dashboard &&
    fixture?.contractVersion === 2 &&
    row.expect_mode === 'act_or_propose' &&
    result.prompt_id === row.id &&
    finalQuestion(result) &&
    dashboard.promptKey === digest(row.id) &&
    verifyDashboardCompletion(dashboard.kind, scored)
  )
    return 'verified-dashboard-before-follow-up';
  const { grade } = result;
  if (
    fixture?.contractVersion !== 2 ||
    !REVIEWED_DEFINITIONS.has(definition) ||
    result.platform_error ||
    grade.pass !== null ||
    replay?.checks !== true ||
    (grade.behavior === 1 && grade.checks !== 0)
  )
    return;
  if (
    row.id === TASK_VIEW &&
    grade.behavior === 1 &&
    grade.checks === 0 &&
    replay.stage === 'completion'
  )
    return 'verified-task-assignee';
  if (
    !FIRST_TURN_CASES.includes(row.id) ||
    replay.stage !== 'clarification' ||
    payload.actions.at(-1)?.name !== 'ask_question' ||
    payload.actions.at(-1).outcome.status !== 'pending'
  )
    return;
  if (isDiscoveryOnly(row.id, payload.actions.slice(0, -1)))
    return 'supported-first-turn-question';
}

// A replay may replace a stale check, never the grade itself. Keep original
// evidence intact and expose both gates in the private result for auditing.
export function applyResolvedChecks(rows, corrections = []) {
  if (!corrections.length) return rows;
  const remaining = new Map(corrections.map((c) => [c.source, c]));
  if (remaining.size !== corrections.length)
    throw new RunError('Duplicate check resolution');
  const updated = rows.map((row) => {
    const key = digest(row);
    const correction = remaining.get(key);
    if (!correction) return row;
    remaining.delete(key);
    const { grade } = row;
    if (
      row.platform_error ||
      row.status !== 'ok' ||
      grade.pass !== null ||
      grade.rubric !== null ||
      !(
        (correction.reason === 'verified-dashboard-before-follow-up' &&
          DASHBOARD_CONTRACTS.get(correction.definition)?.promptKey ===
            correction.promptKey &&
          correction.promptKey === digest(row.prompt_id) &&
          finalQuestion(row)) ||
        (correction.reason === 'verified-task-assignee' &&
          row.prompt_id === TASK_VIEW &&
          grade.behavior === 1 &&
          grade.checks === 0) ||
        (correction.reason === 'supported-first-turn-question' &&
          FIRST_TURN_CASES.includes(row.prompt_id) &&
          (grade.behavior === 0 || grade.checks === 0))
      )
    )
      throw new RunError('Invalid check resolution');
    return {
      ...row,
      grade: { ...grade, checks: 1, behavior: 1 },
      explanation: {
        ...row.explanation,
        checks: correction.reason,
        behavior: correction.reason,
      },
      originalEvaluation: { grade, explanation: row.explanation },
    };
  });
  if (remaining.size) throw new RunError('Unmatched check resolution');
  return updated;
}
