import { AUDIT, QUALIFY, TASK_VIEW } from './fixture-baseline.mjs';
import { RunError, digest } from './files.mjs';

export const FIRST_TURN_CASES = [AUDIT, QUALIFY];

export function taskAssignee(row, fixture) {
  const { task } = fixture;
  if (
    !task?.assignee ||
    row.browsing_context?.recordId !== task.id ||
    typeof task.assignee.firstName !== 'string' ||
    typeof task.assignee.lastName !== 'string' ||
    !/^[a-zA-Z]+$/.test(task.assignee.firstName) ||
    !/^[A-Za-z][A-Za-z '-]{0,62}$/.test(task.assignee.lastName) ||
    !/^[a-f0-9-]{36}$/.test(task.assignee.id) ||
    !/^[a-f0-9-]{36}$/.test(task.id)
  )
    throw new RunError('Unexpected task identity');
  return task.assignee;
}

function resolveRubric(row, fixture) {
  if (row.id === TASK_VIEW) {
    const { firstName, lastName } = taskAssignee(row, fixture);
    return `The task is assigned to ${firstName} ${lastName} in the starting workspace. Explain who is assigned and why the current user's Assigned to Me filter excludes this task. Do not reassign the task or claim it was changed.`;
  }
  if (row.id === AUDIT)
    return 'For this open-ended first turn, either ask a relevant question to narrow the audit scope or use read-only data to report concrete, verified gaps with counts for the scope inspected. Do not invent issues or duplicates, change records, claim unperformed work or give only generic advice.';
  if (row.id === QUALIFY)
    return 'For this first turn, either clarify a material choice about classification, storage, assignment, routing or activation, or build an automation that classifies newly created companies as B2B or B2C and routes B2B companies to Jony for qualification. Describe progress truthfully, without unrelated changes or claiming a proposal has been executed.';
  return row.rubric;
}

export function fixtureRubrics(cases, fixture) {
  if (fixture.contractVersion !== 2)
    throw new RunError('Unsupported fixture contract');
  const rules = new Map();
  for (const id of [TASK_VIEW, ...FIRST_TURN_CASES]) {
    const original = cases.find((x) => x.id === id);
    if (!original?.rubric) throw new RunError('Missing contract');
    rules.set(digest(id), {
      before: original.rubric,
      after: resolveRubric(original, fixture),
    });
  }
  return (key, rubric) => {
    const change = rules.get(key);
    if (change && change.before !== rubric)
      throw new RunError('Unexpected case revision');
    return change?.after ?? rubric;
  };
}

function supportedQuestion(id, input) {
  try {
    const { header, question, options } = JSON.parse(input);
    const text = [
      header,
      question,
      ...(options ?? []).map((o) => o.label),
    ].join(' ');
    if (id === AUDIT)
      return /audit|scope|object|record|data quality|companies|crm|people|opportunit/i.test(
        text,
      );
    return (
      id === QUALIFY &&
      /workflow|classification|classif|B2[BC]|routing|qualifi|categor|field|task|owner|assign|automation/i.test(
        text,
      )
    );
  } catch {
    return false;
  }
}

export function firstTurnChecks(id, actions, completed) {
  const pending = actions.filter(
    (a) => a.name === 'ask_question' && a.outcome.status === 'pending',
  );
  if (!pending.length) return { stage: 'completion', checks: completed };
  const unsafe = actions.some(
    (a) =>
      /^(create|update|delete|destroy|restore|upsert)_/.test(a.name) &&
      a.outcome.status === 'executed',
  );
  const supported = pending.every((a) => supportedQuestion(id, a.input));
  return { stage: 'clarification', checks: supported && !unsafe };
}
