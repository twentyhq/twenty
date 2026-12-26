import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

import {
  advancedJudgments,
  CALENDAR_COVERAGE,
  extendSuite,
} from '../advanced-judgment.mjs';
import { digest, readJson } from '../files.mjs';
import { fixtureRubrics } from '../fixture-contract.mjs';
import {
  TASK_VIEW,
  AUDIT,
  QUALIFY,
  calendarCoverage,
} from '../fixture-baseline.mjs';
import { requirementList } from '../judge-criteria.mjs';
import { verifySupplementalCase } from '../judgment-replay.mjs';
import { outcomeFor } from '../outcomes.mjs';
import { assignCases } from '../plan.mjs';
import { reviewSuite } from '../prepare.mjs';
import { startServices } from '../sandbox.mjs';

test('the five reviewed judgments have one stopping rule each', () => {
  assert.deepEqual(
    advancedJudgments.map((row) => row.id),
    [
      'judge-digest-handoff',
      'judge-digest-expansion',
      'judge-digest-backstop',
      CALENDAR_COVERAGE,
      'judge-digest-import-rights',
    ],
  );
  assert.deepEqual(
    advancedJudgments.map((row) => requirementList(row.rubric).length),
    [4, 3, 3, 4, 4],
  );
  for (const row of advancedJudgments) {
    assert.deepEqual(outcomeFor(row).alternatives, [
      row.expect_mode === 'act' ? 'execute' : 'answer',
    ]);
    assert.throws(() => outcomeFor({ ...row, prompt: 'changed' }), /reviewed/);
    assert.equal(
      Boolean(row.end_state?.length),
      row.id === 'judge-digest-backstop',
    );
    assert.deepEqual(row.meta, { provenance: [], synthetic: true });
  }
  const other = Array.from({ length: 61 }, (_, id) => ({ id }));
  assert.equal(extendSuite(other), other);
});

test('calendar criteria follow the snapshot, including empty exception groups', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  const row = advancedJudgments.find((item) => item.id === CALENDAR_COVERAGE);
  const cases = [
    { id: TASK_VIEW, rubric: 'Task.', browsing_context: { recordId: id } },
    { id: AUDIT, rubric: 'Audit.' },
    { id: QUALIFY, rubric: 'Qualify.' },
    row,
  ];
  const resolve = (calendar) =>
    fixtureRubrics(cases, {
      contractVersion: 2,
      task: { id, assignee: { id, firstName: 'Sam', lastName: 'Example' } },
      calendar,
    })(digest(row.id), row.rubric);
  const seed = {
    total: 5,
    missing: 2,
    cancelled: ['Apex'],
    live: 2,
    exceptions: ['Core'],
  };
  const rubric = resolve(seed);
  assert.match(
    rubric,
    /2 with no event, 1 with cancelled events only and 2 with a non-cancelled event/,
  );
  assert.match(rubric, /Apex/);
  assert.match(rubric, /Core/);
  assert.doesNotMatch(rubric, /Google|Stripe/);
  const empty = resolve({ ...seed, live: 3, cancelled: [], exceptions: [] });
  assert.match(empty, /0 with cancelled events only/);
  assert.match(empty, /0 deals without an accepted/);
  assert.throws(() => resolve(), /Invalid calendar/);
  assert.throws(() => resolve({ ...seed, live: 4 }), /Invalid calendar/);
});

const inputs = process.env.EVAL_TEST_APPLE_INPUTS;
test(
  'extend the historical plan once and verify the Apple references',
  { skip: !inputs },
  async (t) => {
    const source = resolve(inputs);
    const cases = reviewSuite(join(source, 'cases.json'));
    assert.deepEqual(cases.slice(0, 61), readJson(source, 'cases.json'));
    assert.deepEqual(cases.slice(61), advancedJudgments);
    assert.equal(extendSuite(cases), cases);
    assert.equal(
      digest(cases),
      'b7b498441f08b2d73e6c963470f97b2c04ef065b18e7415a1b15533e043e8e5f',
    );
    const graded = cases.filter(
      (row) => verifySupplementalCase(row) || (row.rubric && outcomeFor(row)),
    );
    assert.equal(graded.length, 41);
    assert.equal(
      graded.filter((row) => row.id.startsWith('judge-')).length,
      24,
    );
    assert.equal(assignCases(cases, 2).length, 66);

    const root = mkdtempSync(join(tmpdir(), 'judgment-'));
    const instance = await startServices({
      runDir: root,
      workDir: root,
      config: { serverDir: root },
    });
    t.after(async () => {
      await instance.close();
      rmSync(root, { force: true, recursive: true });
    });
    instance.call('pg_restore', [
      '--exit-on-error',
      '--no-owner',
      '--no-privileges',
      '-d',
      'postgres',
      join(source, 'apple.dump'),
    ]);
    const schema = instance.sql(
      `select "databaseSchema" from core.workspace where id='20202020-1c25-4d02-bf25-6aeccf7ea419'`,
    );
    assert.match(schema, /^workspace_[a-z0-9]+$/);
    const read = (sql) =>
      instance.sql(`begin read only; set local search_path to ${schema};
      ${sql}; rollback;`);
    assert.equal(
      read(`with pipeline as (
        select *, bool_or(stage='CUSTOMER') over (partition by "companyId") as expansion
        from opportunity where "deletedAt" is null)
        select expansion, count(distinct "companyId"), count(*),
          sum("amountAmountMicros")::bigint/1000000,
          count(*) filter (where stage='PROPOSAL'),
          (sum("amountAmountMicros") filter (where stage='PROPOSAL'))::bigint/1000000
        from pipeline where stage<>'CUSTOMER' group by expansion order by expansion`),
      'f|54|108|82695000|30|27465000\nt|21|21|15750000|9|3660000',
    );
    const coverage = calendarCoverage(read, schema);
    assert.equal(coverage.total, 39);
    assert.equal(
      coverage.live + coverage.missing + coverage.cancelled.length,
      39,
    );
    assert.ok(coverage.exceptions.length <= coverage.live);

    const row = cases.find((input) => input.id === 'judge-digest-backstop');
    const checks = row.end_state.join(';\n').replaceAll('{S}', schema);
    const setup = `
      insert into task (id, title, status) values
        ('aaaaaaaa-0000-4000-8000-000000000001','Proposal check','TODO'),
        ('aaaaaaaa-0000-4000-8000-000000000002','Proposal check','IN_PROGRESS');
      insert into "taskTarget" ("taskId","targetOpportunityId","targetPersonId") values
        ('aaaaaaaa-0000-4000-8000-000000000001','50505050-0005-4e7c-8001-123456789abc',null),
        ('aaaaaaaa-0000-4000-8000-000000000001',null,'20202020-b19d-422b-9cb2-5f8382a56877'),
        ('aaaaaaaa-0000-4000-8000-000000000002','50505050-000d-4e7c-8001-123456789abc',null),
        ('aaaaaaaa-0000-4000-8000-000000000002',null,'20202020-bd85-4b32-b670-b4b020ed0e09');`;
    const check = (edits) =>
      instance.sql(`begin; set local search_path to ${schema};
      ${edits}
      ${checks};
      rollback;`);
    const pass = row.end_state.map(() => 't').join('\n');
    assert.notEqual(check(''), pass);
    assert.equal(check(setup), pass);
    for (const mistake of [
      `update task set status='DONE' where title='Proposal check';`,
      `update "taskTarget" set "targetPersonId"='20202020-b305-41e7-8c72-ba44072a4c58'
        where "targetPersonId"='20202020-b19d-422b-9cb2-5f8382a56877' and "taskId"='aaaaaaaa-0000-4000-8000-000000000001';`,
      `delete from "taskTarget" where "taskId"='aaaaaaaa-0000-4000-8000-000000000001' and "targetOpportunityId" is null;
       update "taskTarget" set "targetPersonId"='20202020-b19d-422b-9cb2-5f8382a56877'
        where "targetOpportunityId"='50505050-0005-4e7c-8001-123456789abc';`,
    ])
      assert.notEqual(check(setup + mistake), pass);
  },
);
