import assert from 'node:assert/strict';
import test from 'node:test';
import { QUALIFY } from '../fixture-baseline.mjs';
import { startingSchema } from '../fixture-metadata.mjs';
import { withOutcome } from '../outcomes.mjs';

const schema = {
  contractVersion: 2,
  snapshotSha: 'same',
  catalog: {
    fields: [
      {
        name: 'segment',
        label: 'Segment',
        type: 'SELECT',
        privateValue: 'omit',
      },
    ],
  },
};
const ref = {
  reference: {
    snapshotSha: 'same',
    fields: { company: ['id', 'segment'], person: ['nickname'] },
  },
};
const initial = (f = schema, s = ref) => startingSchema({ id: QUALIFY }, f, s);

test('the verified starting schema is separate from the recorded actions and stopping rule', () => {
  const body = {
    instructions: 'unchanged',
    input: [
      {
        role: 'user',
        content: JSON.stringify({ rubric: 'unchanged', actions: [] }),
      },
    ],
  };
  const rule = { alternatives: ['answer'] };
  const before = withOutcome(body, rule);
  const extra = initial();
  const after = withOutcome(body, rule, extra);
  assert.equal(after.instructions, body.instructions);
  assert.deepEqual(extra, {
    company: {
      allActiveFieldNames: ['id', 'segment'],
      activeNonSystemFields: [
        { name: 'segment', label: 'Segment', type: 'SELECT' },
      ],
    },
  });
  const payload = JSON.parse(after.input[0].content);
  assert.deepEqual(payload.rubricContext.startingWorkspaceBeforeActions, extra);
  delete payload.rubricContext.startingWorkspaceBeforeActions;
  assert.deepEqual(payload, JSON.parse(before.input[0].content));
  assert.equal(startingSchema({ id: 'other' }, schema, ref), undefined);
});

test('missing, ambiguous and mismatched field evidence cannot establish an absent field', () => {
  assert.equal(initial({ ...schema, snapshotSha: 'other' }), undefined);
  for (const names of [
    null,
    [],
    ['id'],
    ['segment', 'segment'],
    ['segment', ''],
  ]) {
    assert.equal(
      initial(schema, {
        reference: { snapshotSha: 'same', fields: { company: names } },
      }),
      undefined,
    );
  }
  for (const fields of [
    [],
    [{}],
    [null],
    schema.catalog.fields.concat(schema.catalog.fields),
  ]) {
    assert.equal(initial({ ...schema, catalog: { fields } }), undefined);
  }
});
