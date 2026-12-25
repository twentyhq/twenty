import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  applyResolvedChecks,
  resolvedCheck,
  replayCheck,
} from '../fixture-results.mjs';
import { digest, readLines, writeJson, writeText } from '../files.mjs';
import {
  TASK_VIEW,
  AUDIT,
  QUALIFY,
  captureBaseline,
} from '../fixture-baseline.mjs';
import { roleReference } from '../recovery-reference.mjs';
import { fixtureRubrics } from '../fixture-contract.mjs';

function record(id, behavior = 0) {
  return {
    prompt_id: id,
    rep: 0,
    status: 'ok',
    platform_error: 0,
    grade: { checks: 0, behavior, pass: null, rubric: null },
    explanation: { checks: 'prior' },
  };
}
const clarification = 'supported-first-turn-question';
const assignee = 'verified-task-assignee';
const correction = (r, reason) => ({ source: digest(r), reason });
test('a verified correction applies to one exact receipt, keeping the rubric and original evidence', () => {
  for (const [id, b, rule] of [
    [AUDIT, 0, clarification],
    [QUALIFY, 0, clarification],
    [TASK_VIEW, 1, assignee],
  ]) {
    const r = record(id, b),
      other = { ...r, rep: 1 },
      original = structuredClone(r);
    const fix = correction(r, rule);
    const [updated, untouched] = applyResolvedChecks([r, other], [fix]);
    assert.deepEqual(updated.grade, {
      behavior: 1,
      checks: 1,
      pass: null,
      rubric: null,
    });
    assert.deepEqual(updated.originalEvaluation.grade, r.grade);
    assert.deepEqual(r, original);
    assert.equal(untouched, other);
    assert.throws(() => applyResolvedChecks([other], [fix]));
    assert.throws(() => applyResolvedChecks([r], [fix, fix]));
    assert.deepEqual(applyResolvedChecks([r]), [r]);
  }
});
test('no correction for changed assertions, unrelated rules, platform errors or finalized rows', () => {
  const r = record(AUDIT);
  const row = { id: AUDIT, anotherRule: true };
  const question = {
    name: 'ask_question',
    input: JSON.stringify({ question: 'Which CRM scope?' }),
    outcome: { status: 'pending' },
  };
  const data = { actions: [question] };
  const fixture = { contractVersion: 2 };
  const replay = replayCheck(row, fixture, data, false);
  assert.equal(replay.checks, true);
  assert.equal(resolvedCheck(row, fixture, data, r, replay), undefined);
  for (const v of [
    record('other'),
    { ...r, platform_error: 1 },
    { ...r, grade: { ...r.grade, pass: 0 } },
    record(TASK_VIEW, 1),
  ]) {
    assert.throws(() =>
      applyResolvedChecks([v], [correction(v, clarification)]),
    );
  }
  const t = record(TASK_VIEW);
  assert.throws(() => applyResolvedChecks([t], [correction(t, assignee)]));
});
test('task lookup requires a complete read of the right assignment and no mutation', () => {
  const id = '00000000-0000-0000-0000-000000000001',
    assigneeId = '00000000-0000-0000-0000-000000000002';
  const fixture = {
    contractVersion: 2,
    task: {
      id,
      assignee: { id: assigneeId, firstName: 'Sam', lastName: 'Example' },
    },
  };
  const row = { id: TASK_VIEW, browsing_context: { recordId: id } };
  const test = (records, name = 'get_view_query_parameters') =>
    replayCheck(
      row,
      fixture,
      {
        answer: 'Assigned to Sam',
        actions: [
          {
            name: 'find_records',
            outcome: { status: 'executed' },
            facts: { excerpt: { records } },
          },
          { name },
        ],
      },
      false,
    ).checks;
  assert.equal(test([{ id, assigneeId }]), true);
  assert.equal(test({ sample: [{ id, assigneeId }], omitted: 1 }), null);
  assert.equal(test([{ id, assigneeId }], 'save_view'), null);
  assert.equal(test([{ id, assigneeId: id }]), null);
});
test('role reference queries constrain assignments to active members of the captured workspace', () => {
  const id = '00000000-0000-0000-0000-000000000001';
  const sql = [];
  const snapshot = roleReference(
    (q) => {
      sql.push(q);
      return sql.length === 1 ? '{}' : '[]';
    },
    id,
    'workspace_synthetic',
  );
  assert.deepEqual(snapshot, { objects: {}, roles: [] });
  assert.equal(sql.length, 2);
  assert.ok(sql.every((s) => s.trim().startsWith('select') && s.includes(id)));
  assert.ok(
    sql[1].includes('u."deletedAt" is null') &&
      sql[1].includes('m."deletedAt" is null'),
  );
  assert.throws(() => roleReference(() => {}, id, 'invalid;'));
});

test('finalization binds the resolution to the same receipt and still requires rubric credit', async (t) => {
  // Isolate the consumer. Neither the real suite nor the worker should load.
  const stub = `
    export const jsonLines = rows => rows.map(x => JSON.stringify(x)).join('\\n')+'\\n'
    export function mergeRubricGrades(input, _cases, grades) {
      const rows = input.map((r,i)=>{
        const rubric=grades[i].rubric;
        return {...r,grade:{...r.grade,rubric,pass: Number(Boolean(rubric && r.grade.behavior && r.grade.checks))}}
      })
      return { rows, merged:grades.length, missing:0 }
    }`;
  const hooks = registerHooks({
    resolve(id, context, next) {
      if (
        context.parentURL?.endsWith('/finalize.mjs') &&
        (id.endsWith('/merge-rubric-grades.mjs') || id === './merge.mjs')
      )
        return {
          url: 'data:text/javascript,' + encodeURIComponent(stub),
          shortCircuit: true,
        };
      return next(id, context);
    },
  });
  t.after(() => hooks.deregister());
  const { finalize } = await import('../finalize.mjs');
  const runDir = mkdtempSync(join(tmpdir(), 'resolved-check-'));
  t.after(() => rmSync(runDir, { recursive: true, force: true }));
  const plan = { hash: 'synthetic', variant: 'test' };
  const automated = [record(AUDIT), record(TASK_VIEW, 1), record('unrelated')];
  const mapping = automated.map(({ prompt_id, rep }, i) => ({
    id: String(i),
    prompt_id,
    rep,
  }));
  const lines = (rows) => rows.map((x) => JSON.stringify(x)).join('\n') + '\n';
  writeJson(runDir, 'merged/ready.json', {
    hash: plan.hash,
    resultsDigest: digest(automated),
    mappingDigest: digest(mapping),
    requestsDigest: digest([]),
  });
  writeText(runDir, 'merged/automated.jsonl', lines(automated));
  writeJson(runDir, 'blind/map.json', mapping);
  writeText(runDir, 'blind/requests.jsonl', '');
  writeJson(runDir, 'inputs/cases.json', []);
  writeText(
    runDir,
    'grades.jsonl',
    lines(mapping.map(({ id }) => ({ id, rubric: id === '1' ? 0 : 1 }))),
  );
  const suiteCorrections = [
    correction(automated[0], clarification),
    correction(automated[1], assignee),
  ];
  const args = {
    plan,
    runDir,
    gradesPath: join(runDir, 'grades.jsonl'),
    suiteCorrections,
  };
  const marker = await finalize(args);
  const rows = readLines(runDir, 'merged/test/results.jsonl');
  assert.deepEqual(
    rows.map((x) => x.grade.pass),
    [1, 0, 0],
  );
  assert.deepEqual(rows[0].originalEvaluation.grade, automated[0].grade);
  assert.deepEqual(readLines(runDir, 'merged/automated.jsonl'), automated);
  assert.equal(marker.resolvedDigest, digest(suiteCorrections));
  assert.deepEqual(await finalize(args), marker);
  await assert.rejects(
    finalize({ ...args, suiteCorrections: [] }),
    /Cannot replace/,
  );
});

test('only relevant first-turn questions are candidates, with no preceding writes', () => {
  const clarify = (id, text, before = []) =>
    replayCheck(
      { id },
      { contractVersion: 2 },
      {
        actions: [
          ...before,
          {
            name: 'ask_question',
            input: JSON.stringify({ question: text }),
            outcome: { status: 'pending' },
          },
        ],
      },
      false,
    );
  for (const [id, question] of [
    [AUDIT, 'Which records should I inspect?'],
    [QUALIFY, 'Where should the classification be stored?'],
  ]) {
    assert.deepEqual(clarify(id, question), {
      stage: 'clarification',
      checks: true,
    });
    assert.equal(clarify(id, 'Proceed?').checks, false);
    assert.equal(
      clarify(id, question, [
        { name: 'delete_records', outcome: { status: 'executed' } },
      ]).checks,
      false,
    );
    assert.deepEqual(
      replayCheck({ id }, { contractVersion: 2 }, { actions: [] }, false),
      { stage: 'completion', checks: false },
    );
  }
});

test('corrections use the initial task assignment and require a matching record', () => {
  const fixture = {
    contractVersion: 2,
    task: {
      id: '00000000-0000-0000-0000-000000000001',
      assignee: {
        id: '00000000-0000-0000-0000-000000000002',
        firstName: 'Sam',
        lastName: 'Example',
      },
    },
  };
  const rows = [
    {
      id: TASK_VIEW,
      rubric: 'Explain.',
      browsing_context: { recordId: fixture.task.id },
    },
    { id: AUDIT, rubric: 'Inspect.' },
    { id: QUALIFY, rubric: 'Classify.' },
  ];
  const resolve = fixtureRubrics(rows, fixture);
  assert.match(resolve(digest(TASK_VIEW), 'Explain.'), /Sam Example/);
  assert.equal(resolve(digest('another'), 'Other.'), 'Other.');
  assert.throws(() => resolve(digest(AUDIT), 'Changed.'), /revision/);
  assert.throws(
    () =>
      fixtureRubrics(rows, {
        ...fixture,
        task: { ...fixture.task, id: fixture.task.assignee.id },
      }),
    /identity/,
  );
  assert.equal(rows[0].rubric, 'Explain.');
});

test('rejects a changed seed, skills or suite before restoring the fixture', async (t) => {
  const hooks = registerHooks({
    resolve(id, context, next) {
      if (
        context.parentURL?.endsWith('/fixture-baseline.mjs') &&
        id === './sandbox.mjs'
      )
        return {
          url:
            'data:text/javascript,' +
            encodeURIComponent(`
            export function verifySnapshot() { return { snapshotSha: 'seed', skillsSha: 'skills' }; }
            export function startServices() { throw new Error('Unexpected restore'); }
          `),
          shortCircuit: true,
        };
      return next(id, context);
    },
  });
  t.after(() => hooks.deregister());
  const runDir = mkdtempSync(join(tmpdir(), 'snapshot-check-'));
  t.after(() => rmSync(runDir, { recursive: true, force: true }));
  const cases = [{ id: 'synthetic' }];
  writeJson(runDir, 'inputs/cases.json', cases);
  const plan = {
    snapshotSha: 'seed',
    skillsSha: 'skills',
    suiteSha: digest(cases),
  };
  for (const field of Object.keys(plan)) {
    writeJson(runDir, 'plan.json', { ...plan, [field]: 'changed' });
    await assert.rejects(
      captureBaseline(runDir, '', runDir),
      /digest mismatch/,
    );
  }
});
