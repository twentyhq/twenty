import assert from 'node:assert/strict';
import test from 'node:test';
import { createObjectNameResolver } from '../record-object-names.mjs';

const objects = [
  ['person', 'people'],
  ['company', 'companies'],
  ['opportunity', 'opportunities'],
  ['workspaceMember', 'workspaceMembers'],
  ['taskTarget', 'taskTargets'],
  ['noteTarget', 'noteTargets'],
  ['customIndex', 'customIndices'],
  ['series', 'series'],
].map(([nameSingular, namePlural], index) => ({
  id: String(index),
  nameSingular,
  namePlural,
}));

test('resolves both names using only the supplied workspace', () => {
  const resolve = createObjectNameResolver(objects);
  for (const { nameSingular, namePlural } of objects) {
    assert.equal(resolve(nameSingular), nameSingular);
    assert.equal(resolve(namePlural), nameSingular);
  }
  for (const name of [
    'persons',
    'Company',
    'constructor',
    '__proto__',
    '',
    null,
    undefined,
  ])
    assert.equal(resolve(name), name);

  const other = createObjectNameResolver([
    { id: 'different', nameSingular: 'people', namePlural: 'peoples' },
  ]);
  assert.equal(other('people'), 'people');
  assert.equal(createObjectNameResolver()('people'), 'people');
});

test('rejects invalid metadata and aliases shared by different objects', () => {
  const person = objects[0];
  for (const entries of [
    null,
    [],
    [null],
    [person, person],
    [{ ...person, namePlural: '' }],
    [person, { ...objects[1], nameSingular: 'people' }],
  ])
    assert.throws(
      () => createObjectNameResolver(entries),
      /object name metadata/,
    );
});
