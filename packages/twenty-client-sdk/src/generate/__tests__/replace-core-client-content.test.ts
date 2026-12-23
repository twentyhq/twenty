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

import {
  createProgram,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
} from 'typescript';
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

  const readCoreBundles = async () => ({
    esm: await readFile(join(packageRoot, 'dist', 'core.mjs'), 'utf-8'),
    commonJs: await readFile(join(packageRoot, 'dist', 'core.cjs'), 'utf-8'),
  });

  const typeCheckAgainstGeneratedClient = async (statement: string) => {
    const fixturePath = join(packageRoot, 'consumer.ts');

    await writeFile(
      fixturePath,
      `import { createClient } from './dist/core/generated';

const client = createClient();

export const run = async () => {
  ${statement}
};
`,
    );

    return getPreEmitDiagnostics(
      createProgram([fixturePath], {
        noEmit: true,
        strict: true,
        skipLibCheck: true,
        types: [],
      }),
    ).map((diagnostic) =>
      flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
    );
  };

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
    expect(fetch).toHaveBeenCalledTimes(1);

    const [calledUrl, requestInit] = fetch.mock.calls[0];

    expect(calledUrl).toBe('http://test.local');
    expect(requestInit?.method).toBe('POST');
    expect(JSON.parse(String(requestInit?.body)).query).toContain(
      'person(id:$v1){id,name}',
    );
    expect(coreModule.enumPersonStageEnum).toEqual({
      NEW: 'NEW',
      DONE: 'DONE',
    });
    expect(coreModule.isPerson({ __typename: 'Person' })).toBe(true);
  }, 60000);

  it('writes the same bundles for a runtime client as for a full one', async () => {
    await replaceCoreClient({ packageRoot, schema: SCHEMA });

    const fullBundles = await readCoreBundles();

    await replaceCoreClient({
      packageRoot,
      schema: SCHEMA,
      content: 'runtime',
    });

    expect(await readCoreBundles()).toEqual(fullBundles);
  }, 60000);

  it('writes the same bundles whatever directory they are built in', async () => {
    await replaceCoreClient({
      packageRoot,
      schema: SCHEMA,
      content: 'runtime',
    });

    const bundles = await readCoreBundles();

    await rm(packageRoot, { recursive: true, force: true });
    packageRoot = await mkdtemp(join(tmpdir(), 'twenty-core-client-content-'));
    await mkdir(join(packageRoot, 'dist'), { recursive: true });

    await replaceCoreClient({
      packageRoot,
      schema: SCHEMA,
      content: 'runtime',
    });

    expect(await readCoreBundles()).toEqual(bundles);
  }, 60000);

  it('writes the same bundles whatever order the schema is declared in', async () => {
    await replaceCoreClient({
      packageRoot,
      schema: SCHEMA,
      content: 'runtime',
    });

    const bundles = await readCoreBundles();

    await replaceCoreClient({
      packageRoot,
      schema: `
enum PersonStageEnum {
  NEW
  DONE
}

type Person {
  stage: PersonStageEnum
  name: String
  id: ID!
}

type Query {
  person(id: ID!): Person
}
`,
      content: 'runtime',
    });

    expect(await readCoreBundles()).toEqual(bundles);
  }, 60000);

  it('accepts a package root relative to the current directory', async () => {
    await rm(packageRoot, { recursive: true, force: true });
    packageRoot = await mkdtemp('twenty-core-client-content-');
    await mkdir(join(packageRoot, 'dist'), { recursive: true });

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

  it('leaves sources without bundles for a types client', async () => {
    await replaceCoreClient({ packageRoot, schema: SCHEMA, content: 'types' });

    const generatedFiles = await listFiles(
      join(packageRoot, 'dist', 'core', 'generated'),
    );

    expect(generatedFiles).toEqual(
      expect.arrayContaining(['index.ts', 'schema.ts', 'types.ts']),
    );
    expect(
      generatedFiles.filter((file) => /\.(mjs|cjs|graphql|json)$/.test(file)),
    ).toEqual([]);
    expect(await readCoreBundles()).toEqual({
      esm: STUB_CORE_MODULE,
      commonJs: STUB_CORE_MODULE,
    });
  }, 60000);

  it('type-checks requests and responses against a types client', async () => {
    await replaceCoreClient({ packageRoot, schema: SCHEMA, content: 'types' });

    expect(
      await typeCheckAgainstGeneratedClient(
        `const { person } = await client.query({ person: { __args: { id: '1' }, name: true } });
  const name: string | null | undefined = person?.name;
  return name;`,
      ),
    ).toEqual([]);
    expect(
      await typeCheckAgainstGeneratedClient(
        `return client.query({ person: { __args: { id: 1 }, name: true } });`,
      ),
    ).toEqual([expect.stringContaining("Type 'number' is not assignable")]);
    expect(
      await typeCheckAgainstGeneratedClient(
        `const { person } = await client.query({ person: { __args: { id: '1' }, name: true } });
  return person?.stage;`,
      ),
    ).toEqual([expect.stringContaining("'stage' does not exist")]);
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
