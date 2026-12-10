import { existsSync } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { replaceCoreClient } from '../generate-core-client';

const SCHEMA = `
type Query {
  person(id: ID!): Person
}

type Person {
  id: ID!
  name: String
  stage: PersonStageEnum
}

enum PersonStageEnum {
  NEW
  DONE
}
`;

const STUB_CORE_MODULE = 'export const isStub = true;';

const listFiles = async (directory: string) =>
  (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name).slice(directory.length + 1),
    )
    .sort();

describe('replaceCoreClient content', () => {
  let packageRoot: string;

  beforeEach(async () => {
    packageRoot = await mkdtemp(join(tmpdir(), 'twenty-core-client-content-'));

    await mkdir(join(packageRoot, 'dist'), { recursive: true });
    await writeFile(join(packageRoot, 'dist', 'core.mjs'), STUB_CORE_MODULE);
    await writeFile(join(packageRoot, 'dist', 'core.cjs'), STUB_CORE_MODULE);
  });

  afterEach(async () => {
    await rm(packageRoot, { recursive: true, force: true });
  });

  it('leaves only the two bundles for a runtime client', async () => {
    await replaceCoreClient({
      packageRoot,
      schema: SCHEMA,
      content: 'runtime',
    });

    expect(await listFiles(packageRoot)).toEqual([
      'dist/core.cjs',
      'dist/core.mjs',
    ]);
  }, 60000);

  it('builds queries and exposes enums from a runtime client', async () => {
    await replaceCoreClient({
      packageRoot,
      schema: SCHEMA,
      content: 'runtime',
    });

    const coreModule = await import(
      `${pathToFileURL(join(packageRoot, 'dist', 'core.mjs')).href}?t=${Date.now()}`
    );
    const fetch = vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit) =>
        new Response(JSON.stringify({ data: { person: { id: '1' } } }), {
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    const client = coreModule.createClient({ url: 'http://test.local', fetch });

    const result = await client.query({
      person: { __args: { id: '1' }, id: true, name: true },
    });

    expect(result).toEqual({ person: { id: '1' } });
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body)).query).toContain(
      'person(id:$v1){id,name}',
    );
    expect(coreModule.enumPersonStageEnum).toEqual({
      NEW: 'NEW',
      DONE: 'DONE',
    });
    expect(coreModule.isPerson({ __typename: 'Person' })).toBe(true);
  }, 60000);

  it('leaves the sources that type-check, without bundles, for a types client', async () => {
    await replaceCoreClient({ packageRoot, schema: SCHEMA, content: 'types' });

    const generatedDirectory = join(packageRoot, 'dist', 'core', 'generated');
    const generatedFiles = await listFiles(generatedDirectory);

    expect(generatedFiles).toEqual(
      expect.arrayContaining(['index.ts', 'schema.ts', 'types.ts']),
    );
    expect(
      generatedFiles.filter((file) => /\.(mjs|cjs|graphql|json)$/.test(file)),
    ).toEqual([]);
    expect(
      await readFile(join(generatedDirectory, 'schema.ts'), 'utf-8'),
    ).toContain('export interface Person {');
    expect(await readFile(join(packageRoot, 'dist', 'core.mjs'), 'utf-8')).toBe(
      STUB_CORE_MODULE,
    );
  }, 60000);

  it('keeps the lookup table out of a types client', async () => {
    await replaceCoreClient({ packageRoot, schema: SCHEMA, content: 'types' });

    expect(
      await readFile(
        join(packageRoot, 'dist', 'core', 'generated', 'types.ts'),
        'utf-8',
      ),
    ).not.toContain('Person');
  }, 60000);

  it('keeps sources and bundles by default', async () => {
    await replaceCoreClient({ packageRoot, schema: SCHEMA });

    const generatedDirectory = join(packageRoot, 'dist', 'core', 'generated');

    expect(existsSync(join(generatedDirectory, 'schema.graphql'))).toBe(true);
    expect(existsSync(join(generatedDirectory, 'schema.ts'))).toBe(true);
    expect(existsSync(join(generatedDirectory, 'index.mjs'))).toBe(true);
    expect(
      await readFile(join(packageRoot, 'dist', 'core.mjs'), 'utf-8'),
    ).not.toBe(STUB_CORE_MODULE);
  }, 60000);
});
