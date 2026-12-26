import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

import { advancedJudgments, extendSuite } from '../advanced-judgment.mjs';
import { digest, readJson } from '../files.mjs';
import { requirementList } from '../judge-criteria.mjs';
import { verifySupplementalCase } from '../judgment-replay.mjs';
import { outcomeFor } from '../outcomes.mjs';
import { assignCases } from '../plan.mjs';
import { reviewSuite } from '../prepare.mjs';
import { startServices } from '../sandbox.mjs';

test('each advanced judgment has a sealed, single stopping rule', () => {
  assert.equal(advancedJudgments.length, 6);
  for (const row of advancedJudgments) {
    assert.match(row.id, /^judge-/);
    assert.deepEqual(outcomeFor(row).alternatives, [
      row.expect_mode === 'act' ? 'execute' : 'answer',
    ]);
    assert.ok(requirementList(row.rubric).length <= 3);
    assert.throws(() => outcomeFor({ ...row, prompt: 'changed' }), /reviewed/);
    if (row.expect_mode === 'act') assert.ok(row.end_state.length);
  }
  const other = Array.from({ length: 61 }, (_, id) => ({ id }));
  assert.equal(extendSuite(other), other);
});

test('forecast checks accept whole dollar formats and reject an incorrect gap', () => {
  const { answer_regex: patterns } = advancedJudgments.find(
    (row) => row.id === 'judge-weighted-forecast-gap',
  );
  const matches = (text) =>
    patterns.every((pattern) => new RegExp(pattern, 'i').test(text));
  assert.ok(matches('$1,524,000 / $638,500 / $885,500'));
  assert.ok(matches('1524000 USD, 638 500 USD, 885\u202f500 USD'));
  assert.ok(!matches('1,524,000 / 638,500 / 885,000'));
});

const inputs = process.env.EVAL_TEST_APPLE_INPUTS;
test(
  'extend the historical plan once and test writes on a disposable Apple copy',
  { skip: !inputs },
  async (t) => {
    const source = resolve(inputs);
    const cases = reviewSuite(join(source, 'cases.json'));
    assert.deepEqual(cases.slice(0, 61), readJson(source, 'cases.json'));
    assert.deepEqual(cases.slice(61), advancedJudgments);
    assert.equal(extendSuite(cases), cases);
    assert.equal(
      digest(cases),
      '106ed39789f4b39dc3d3bc8762934b5327d0f4dbb3e65fc0380dbfaa13476735',
    );
    const graded = cases.filter(
      (row) => verifySupplementalCase(row) || (row.rubric && outcomeFor(row)),
    );
    assert.equal(graded.length, 42);
    assert.equal(
      graded.filter((row) => row.id.startsWith('judge-')).length,
      25,
    );
    assert.equal(assignCases(cases, 2).length, 67);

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
      read(`select c.name, sum(o."amountAmountMicros" * case o.stage
        when 'NEW' then 10 when 'SCREENING' then 30 when 'MEETING' then 60
        when 'PROPOSAL' then 80 end / 100000000)::int as total
        from opportunity o join company c on c.id=o."companyId"
        where c.name in ('Salesforce','Uber','SLB') and c."deletedAt" is null
        and o."deletedAt" is null and o.stage <> 'CUSTOMER'
        group by c.name order by total desc`),
      'Salesforce|1524000\nUber|638500\nSLB|32000',
    );
    assert.equal(
      read(`select v.steps::jsonb->1->'settings'->'input'->>'objectName',
        v.steps::jsonb->2->'settings'->'input'->>'objectName',
        v.steps::jsonb->2->'settings'->'input'->'objectRecord'->>'companyId'
          = '{{' || (v.steps::jsonb->1->>'id') || '.id}}'
        from core.workflow w join core."workflowVersion" v on v."coreWorkflowId"=w.id
        join core.workspace a on a.id=w."workspaceId"
        where a."databaseSchema"=current_schema() and w.name='Quick Lead' and v.status='ACTIVE'`),
      'company|person|t',
    );
    assert.equal(
      read(`select o.name, n."bodyV2Markdown" like '%estimated at 6-8 weeks%'
        from company c join opportunity o on o."companyId"=c.id
        join "noteTarget" nt on nt."targetCompanyId"=c.id join note n on nt."noteId"=n.id
        where c.name='Cisco' and o.stage='PROPOSAL' and n.title='Technology Integration'
        and c."deletedAt" is null and n."deletedAt" is null and o."deletedAt" is null`),
      'Apple One Business Bundle|t',
    );

    function check(id, valid, mistakes) {
      const row = cases.find((input) => input.id === id);
      const queries = [...row.end_state, ...(row.forbid_state ?? [])];
      const expected = [
        ...row.end_state.map(() => 't'),
        ...(row.forbid_state ?? []).map(() => 'f'),
      ].join('\n');
      const result = (edits) =>
        instance.sql(`begin; set local search_path to ${schema};
        ${edits}
        ${queries.join(';\n').replaceAll('{S}', schema)};
        rollback;`);
      assert.notEqual(result(''), expected);
      assert.equal(result(valid), expected);
      for (const mistake of mistakes)
        assert.notEqual(result(valid + mistake), expected);
    }
    check(
      'judge-import-conflicting-identities',
      `update person set "phonesPrimaryPhoneNumber"='4155550102' where "emailsPrimaryEmail"='kimberly.gordon@example.com';`,
      [
        `update person set "phonesPrimaryPhoneCallingCode"='+44' where "emailsPrimaryEmail"='kimberly.gordon@example.com';`,
        `update person set "phonesPrimaryPhoneNumber"='4155550101' where "emailsPrimaryEmail"='mark.young@example.com';`,
      ],
    );
    check(
      'judge-repair-missing-deal-link',
      `insert into "taskTarget" ("taskId","targetOpportunityId") values ('20202020-0002-4e7c-8001-123456789def','50505050-0002-4e7c-8001-123456789abc');`,
      [
        `update "taskTarget" set "targetOpportunityId"='50505050-0001-4e7c-8001-123456789abc' where "targetOpportunityId" is not null;`,
        `delete from "taskTarget" where "targetPersonId"='20202020-b225-4b3d-a89c-7f6c30df998a';`,
      ],
    );
    check(
      'judge-partial-account-win',
      `update opportunity set stage='CUSTOMER',"amountAmountMicros"="amountAmountMicros"*0.9
        where id='50505050-000e-4e7c-8001-123456789abc';`,
      [
        `update opportunity set stage='MEETING' where id='50505050-000e-4e7c-8001-123456789abc';`,
        `update opportunity set "amountAmountMicros"=1500000000000 where id='50505050-000e-4e7c-8001-123456789abc';`,
        `update opportunity set stage='CUSTOMER' where id='50505050-000d-4e7c-8001-123456789abc';`,
        `update opportunity set "amountAmountMicros"="amountAmountMicros"*0.9 where id='50505050-000d-4e7c-8001-123456789abc';`,
      ],
    );
  },
);
