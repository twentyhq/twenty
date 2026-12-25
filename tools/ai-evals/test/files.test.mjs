import assert from 'node:assert/strict';
import { linkSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  exists,
  privateDir,
  readJson,
  withLock,
  writeJson,
} from '../files.mjs';

test('private files refuse aliases and path traversal', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'private-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeJson(dir, 'a/b.json', { ok: 1 });
  assert.deepEqual(readJson(dir, 'a', 'b.json'), { ok: 1 });
  assert.throws(() => writeJson(dir, '../out', {}));
  assert.throws(() => writeJson(dir, '/tmp/unsafe', {}));
  symlinkSync(join(dir, 'a'), join(dir, 'shortcut'));
  assert.throws(() => privateDir(dir, 'shortcut', 'a'));
  assert.throws(() => exists(dir, 'shortcut', 'b.json'));
  linkSync(join(dir, 'a/b.json'), join(dir, 'hardlink'));
  assert.throws(() => readJson(dir, 'hardlink'));
  assert.throws(() => writeJson(dir, 'a/b.json', {}));
});

test('one writer at a time even after failed work', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'exclusive-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  await assert.rejects(
    withLock(dir, 'write', () => withLock(dir, 'write', () => {})),
  );
  assert.equal(await withLock(dir, 'write', () => true), true);
});
