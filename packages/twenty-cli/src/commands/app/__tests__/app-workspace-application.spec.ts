import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { isArray, isString } from '@sniptt/guards';
import { getFieldUniversalIdentifier } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { readGraphqlRequest } from '@/__tests__/utils/read-graphql-request';
import {
  parseSingleJsonLine,
  runCliForTest,
} from '@/__tests__/utils/run-cli-for-test';
import {
  type RecordedRequest,
  sendJson,
  startTestServer,
} from '@/__tests__/utils/start-test-server';
import { buildTestAppWorker } from '@/app/__tests__/utils/build-test-app-worker';
import { installTestClientSdk } from '@/app/__tests__/utils/install-test-client-sdk';
import { readExecManifest } from '@/app/exec/read-exec-manifest';
import { WORKSPACE_APPLICATION_PLACEHOLDER_UNIVERSAL_IDENTIFIER } from '@/app/workspace-application/workspace-application-placeholder-universal-identifier.constant';
import { createOutput } from '@/output/create-output';

const worker = vi.hoisted(() => ({ modulePath: '', execArgv: [] as string[] }));

vi.mock('@/app/get-app-worker-launch', () => ({
  getAppWorkerLaunch: () => worker,
}));

const REPOSITORY_ROOT = fileURLToPath(
  new URL('../../../../../../', import.meta.url),
);
const FIXTURE_PATH = join(
  REPOSITORY_ROOT,
  'packages/twenty-apps/fixtures/minimal-app',
);

const ACME = {
  apiKey: 'acme-key',
  id: '48eb6ca1-dbd6-492e-8b53-5785a266c454',
  displayName: 'Acme',
  applicationUniversalIdentifier: '6a0c9d8e-8f5f-4c43-9b8e-0e1f2a3b4c5d',
};
const GLOBEX = {
  apiKey: 'globex-key',
  id: '0b8a3a52-31f0-4d1c-9d3f-6f1f4c3a7f10',
  displayName: 'Globex',
  applicationUniversalIdentifier: '7b1d0e9f-9a6a-4d54-8c9f-1f2a3b4c5d6e',
};
const WORKSPACES = [ACME, GLOBEX];

const APPLICATION_PATH = 'src/application.config.ts';
const APPLICATION_SOURCE = `import { defineWorkspaceApplication } from 'twenty-sdk/define';

export default defineWorkspaceApplication({
  displayName: 'Workspace app',
  description: 'Configuration of the workspace',
});
`;
const ROLE_SOURCE = `import { defineApplicationRole } from 'twenty-sdk/define';

export default defineApplicationRole({
  universalIdentifier: 'e1e2e3e4-e5e6-4000-8000-000000000040',
  label: 'Workspace app role',
});
`;
const LOGIC_FUNCTION_SOURCE = `import {
  defineLogicFunction,
  getWorkspaceApplicationUniversalIdentifier,
} from 'twenty-sdk/define';

const handler = () => getWorkspaceApplicationUniversalIdentifier();

export default defineLogicFunction({
  universalIdentifier: 'e1e2e3e4-e5e6-4000-8000-000000000010',
  name: 'read-identifier',
  timeoutSeconds: 5,
  handler,
  httpRouteTriggerSettings: {
    path: '/read-identifier',
    httpMethod: 'GET',
    isAuthRequired: false,
  },
});
`;
const FRONT_COMPONENT_SOURCE = `import {
  defineFrontComponent,
  getWorkspaceApplicationUniversalIdentifier,
} from 'twenty-sdk/define';

const Panel = () => <p>{getWorkspaceApplicationUniversalIdentifier()}</p>;

export default defineFrontComponent({
  universalIdentifier: 'e1e2e3e4-e5e6-4000-8000-000000000020',
  name: 'panel',
  component: Panel,
});
`;

type ServerManifest = Record<string, unknown>;

const state: {
  isEnabled: boolean;
  exportOverrides: ServerManifest;
} = { isEnabled: true, exportOverrides: {} };
const syncedManifests = new Map<string, ServerManifest>();
const plannedManifests: ServerManifest[] = [];
const uploads = new Map<string, string>();
const uploadPaths = new Map<string, string>();

const getWorkspace = ({ headers }: RecordedRequest) =>
  WORKSPACES.find(
    ({ apiKey }) => headers.authorization === `Bearer ${apiKey}`,
  ) ?? ACME;

const getManifestApplicationIdentifier = (manifest: ServerManifest) =>
  isPlainObject(manifest.application)
    ? manifest.application.universalIdentifier
    : undefined;

const server = await startTestServer((request, response) => {
  if (request.method === 'PUT') {
    uploads.set(uploadPaths.get(request.path) ?? '', request.body);

    return sendJson(response, 200, {});
  }

  const { query, arguments: variables } = readGraphqlRequest(request);
  const workspace = getWorkspace(request);
  const manifest = isPlainObject(variables.manifest) ? variables.manifest : {};

  if (query.includes('syncApplication')) {
    if (variables.dryRun === true) {
      plannedManifests.push(manifest);
    } else {
      syncedManifests.set(workspace.id, manifest);
    }

    return sendJson(response, 200, {
      data: {
        syncApplication: {
          applicationUniversalIdentifier:
            getManifestApplicationIdentifier(manifest),
          actions: [],
        },
      },
    });
  }

  if (query.includes('currentWorkspace')) {
    return sendJson(response, 200, {
      data: {
        currentWorkspace: {
          id: workspace.id,
          displayName: workspace.displayName,
          workspaceCustomApplication: {
            universalIdentifier: workspace.applicationUniversalIdentifier,
          },
          featureFlags: [
            {
              key: FeatureFlagKey.IS_WORKSPACE_CONFIGURATION_AS_CODE_ENABLED,
              value: state.isEnabled,
            },
          ],
        },
      },
    });
  }

  if (query.includes('findApplicationPendingDeferredOperationCount')) {
    return sendJson(response, 200, {
      data: { findApplicationPendingDeferredOperationCount: 0 },
    });
  }

  if (query.includes('createDevelopmentApplication')) {
    return sendJson(response, 200, {
      data: {
        createDevelopmentApplication: {
          id: 'application-id',
          universalIdentifier: variables.universalIdentifier,
        },
      },
    });
  }

  if (query.includes('findApplicationFiles')) {
    return sendJson(response, 200, { data: { findApplicationFiles: [] } });
  }

  if (query.includes('createApplicationFileUploads')) {
    const files = (isArray(variables.files) ? variables.files : []).filter(
      isPlainObject,
    );

    files.forEach((file, index) => {
      if (isString(file.filePath) && isString(file.fileFolder)) {
        uploadPaths.set(
          `/upload/${index}`,
          `${file.fileFolder}:${file.filePath}`,
        );
      }
    });

    return sendJson(response, 200, {
      data: {
        createApplicationFileUploads: {
          targets: files.map((file, index) => ({
            fileId: `file-${index}`,
            filePath: file.filePath,
            uploadUrl: `${server.url}/upload/${index}`,
            contentType: 'application/octet-stream',
          })),
          errors: [],
        },
      },
    });
  }

  if (query.includes('completeApplicationFileUploads')) {
    return sendJson(response, 200, {
      data: { completeApplicationFileUploads: { errors: [] } },
    });
  }

  if (query.includes('exportApplication')) {
    const exported = {
      ...syncedManifests.get(workspace.id),
      ...state.exportOverrides,
    };

    return sendJson(response, 200, {
      data: {
        exportApplication: {
          application: {
            universalIdentifier: workspace.applicationUniversalIdentifier,
            displayName: 'Workspace app',
            sourceType: 'LOCAL',
          },
          manifest: { ...exported, frontComponents: [], logicFunctions: [] },
          coverage: [],
          files: [],
        },
      },
    });
  }

  if (query.includes('applicationCoreGraphqlSchema')) {
    return sendJson(response, 200, {
      data: { applicationCoreGraphqlSchema: 'type Query { ping: String }' },
    });
  }

  return sendJson(response, 400, { errors: [{ message: 'Unexpected' }] });
});

let workerDirectory: string;

beforeAll(async () => {
  workerDirectory = await mkdtemp(join(tmpdir(), 'twenty-workspace-worker-'));
  await buildTestAppWorker(workerDirectory);
  worker.modulePath = join(workerDirectory, 'app-worker.cjs');
}, 60_000);

afterAll(async () => {
  await server.close();
  await rm(workerDirectory, { recursive: true, force: true });
});

describe('projects using defineWorkspaceApplication', () => {
  let appPath: string;

  const run = async (command: string[], ...options: string[]) => {
    const isStreaming = ['dev', 'logs'].includes(command[0]);
    const result = await runCliForTest([
      'app',
      ...command,
      '--path',
      appPath,
      ...options,
      ...(isStreaming ? ['--format', 'ndjson'] : ['--json']),
    ]);

    if (isStreaming) {
      const events = result.stdout.trim().split('\n');

      return {
        ...result,
        envelope: { error: JSON.parse(events[events.length - 1]).data },
      };
    }

    return { ...result, envelope: parseSingleJsonLine(result.stdout) };
  };
  const runOrThrow = async (command: string[], ...options: string[]) => {
    const result = await run(command, ...options);

    expect(result.exitCode, JSON.stringify(result.envelope)).toBe(0);

    return result;
  };
  const useWorkspace = ({ apiKey }: { apiKey: string }) =>
    vi.stubEnv('TWENTY_API_KEY', apiKey);
  const installClientSdk = () =>
    installTestClientSdk(join(appPath, 'node_modules', 'twenty-client-sdk'));
  const addInvoiceObject = () =>
    runOrThrow(
      ['add', 'object'],
      '--name',
      'invoice',
      '--name-plural',
      'invoices',
      '--create-page-layout',
    );
  const readViewSource = async () => {
    const [fileName] = await readdir(join(appPath, 'src/views'));

    return {
      relativePath: `src/views/${fileName}`,
      content: await readFile(join(appPath, 'src/views', fileName), 'utf8'),
    };
  };

  beforeEach(async () => {
    vi.stubEnv('TWENTY_API_URL', server.url);
    vi.stubEnv('TWENTY_REMOTE', '');
    vi.stubEnv('CI', '');
    useWorkspace(ACME);
    state.isEnabled = true;
    state.exportOverrides = {};
    syncedManifests.clear();
    plannedManifests.length = 0;
    uploads.clear();
    uploadPaths.clear();
    server.requests.length = 0;

    appPath = await mkdtemp(join(tmpdir(), 'twenty-workspace-app-'));
    await mkdir(join(appPath, 'src'));
    await mkdir(join(appPath, 'node_modules'));
    await writeFile(
      join(appPath, 'package.json'),
      JSON.stringify({
        name: 'workspace-app',
        version: '0.1.0',
        devDependencies: { 'twenty-sdk': '*' },
      }),
    );
    for (const name of ['yarn.lock', 'tsconfig.json']) {
      await cp(join(FIXTURE_PATH, name), join(appPath, name));
    }
    await writeFile(join(appPath, APPLICATION_PATH), APPLICATION_SOURCE);
    await writeFile(join(appPath, 'src/application.role.ts'), ROLE_SOURCE);

    for (const name of [
      'twenty-sdk',
      'react',
      'react-dom',
      'typescript',
      '@types',
    ]) {
      await symlink(
        join(REPOSITORY_ROOT, 'node_modules', name),
        join(appPath, 'node_modules', name),
        'dir',
      );
    }
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(appPath, { recursive: true, force: true });
  });

  it('plans one project against two workspaces with the identifiers of each', async () => {
    const added = await addInvoiceObject();
    const { content } = await readViewSource();

    expect(added.envelope.warnings ?? []).toEqual([]);
    expect(content).toContain('getWorkspaceApplicationUniversalIdentifier()');
    expect(content).not.toContain(
      WORKSPACE_APPLICATION_PLACEHOLDER_UNIVERSAL_IDENTIFIER,
    );

    for (const workspace of WORKSPACES) {
      useWorkspace(workspace);
      const { envelope } = await runOrThrow(['plan']);
      const manifest = JSON.stringify(plannedManifests.at(-1));
      const [object] = plannedManifests.at(-1)?.objects as {
        universalIdentifier: string;
      }[];

      expect(envelope.data.workspace).toEqual({
        id: workspace.id,
        displayName: workspace.displayName,
      });
      expect(plannedManifests.at(-1)).toMatchObject({
        application: {
          universalIdentifier: workspace.applicationUniversalIdentifier,
        },
      });

      for (const { applicationUniversalIdentifier } of WORKSPACES) {
        const createdAtIdentifier = getFieldUniversalIdentifier({
          applicationUniversalIdentifier,
          objectUniversalIdentifier: object.universalIdentifier,
          name: 'createdAt',
        });

        expect(manifest.includes(createdAtIdentifier)).toBe(
          applicationUniversalIdentifier ===
            workspace.applicationUniversalIdentifier,
        );
      }
    }
  }, 120_000);

  it('names the target workspace in the readable plan', async () => {
    const { stdout } = await runCliForTest(['app', 'plan', '--path', appPath]);

    expect(stdout).toContain(`Workspace: ${ACME.displayName} (${ACME.id})`);
  }, 60_000);

  it('applies bundles holding the identifier, and asks before changing workspace', async () => {
    await installClientSdk();
    await writeFile(
      join(appPath, 'src/read-identifier.function.ts'),
      LOGIC_FUNCTION_SOURCE,
    );
    await writeFile(
      join(appPath, 'src/panel.front-component.tsx'),
      FRONT_COMPONENT_SOURCE,
    );
    await runOrThrow(['apply']);

    const readUpload = (folder: string) =>
      [...uploads].find(([path]) => path.startsWith(`${folder}:`))?.[1] ?? '';
    const bundlePath = join(appPath, 'uploaded-function.mjs');

    await writeFile(
      bundlePath,
      readUpload('BuiltLogicFunction').replace(
        /^\/\/# sourceMappingURL.*$/m,
        '',
      ),
    );
    const bundle = await import(pathToFileURL(bundlePath).href);

    expect(bundle.default.config.handler()).toBe(
      ACME.applicationUniversalIdentifier,
    );
    expect(readUpload('BuiltFrontComponent')).toContain(
      ACME.applicationUniversalIdentifier,
    );

    await runOrThrow(['apply']);
    useWorkspace(GLOBEX);
    const refused = await run(['apply']);

    expect(refused.exitCode).toBe(2);
    expect(refused.envelope.error).toMatchObject({
      code: 'CONFIRMATION_REQUIRED',
      message: expect.stringContaining(ACME.id),
    });
    expect(refused.envelope.error.message).toContain(
      `${GLOBEX.displayName} (${GLOBEX.id})`,
    );
    expect(syncedManifests.has(GLOBEX.id)).toBe(false);

    const refusedDev = await run(['dev']);

    expect(refusedDev.exitCode).toBe(2);
    expect(refusedDev.envelope.error.code).toBe('CONFIRMATION_REQUIRED');

    await runOrThrow(['apply'], '--yes');

    expect(syncedManifests.get(GLOBEX.id)).toMatchObject({
      application: {
        universalIdentifier: GLOBEX.applicationUniversalIdentifier,
      },
    });

    for (const workspace of WORKSPACES) {
      useWorkspace(workspace);
      await runOrThrow(['plan']);

      expect(plannedManifests.at(-1)).toEqual(
        syncedManifests.get(workspace.id),
      );
    }
  }, 180_000);

  it('pulls without rewriting the application file or writing the identifier', async () => {
    await addInvoiceObject();
    await runOrThrow(['apply']);

    const synced = syncedManifests.get(ACME.id);
    const [view] = synced?.views as Record<string, unknown>[];
    const { relativePath } = await readViewSource();

    state.exportOverrides = {
      views: [{ ...view, name: 'Renamed view' }],
      application: {
        ...(isPlainObject(synced?.application) ? synced.application : {}),
        description: 'Changed in the workspace',
      },
    };
    const { envelope } = await runOrThrow(['pull']);
    const pulledView = await readFile(join(appPath, relativePath), 'utf8');

    expect(pulledView).toContain('Renamed view');
    expect(pulledView).toContain(
      'getWorkspaceApplicationUniversalIdentifier()',
    );
    expect(pulledView).not.toContain(ACME.applicationUniversalIdentifier);
    expect(await readFile(join(appPath, APPLICATION_PATH), 'utf8')).toBe(
      APPLICATION_SOURCE,
    );
    expect(JSON.stringify(envelope.data)).toContain(
      'pull does not rewrite defineWorkspaceApplication',
    );
  }, 120_000);

  it('builds offline with a placeholder and says the output cannot be applied', async () => {
    const { envelope } = await runOrThrow(['build']);

    expect(envelope.data.application.universalIdentifier).toBe(
      WORKSPACE_APPLICATION_PLACEHOLDER_UNIVERSAL_IDENTIFIER,
    );
    expect(JSON.stringify(envelope)).toContain('cannot be applied');
    expect(server.requests).toEqual([]);
  }, 60_000);

  it.each([
    [['plan']],
    [['apply']],
    [['dev']],
    [['pull']],
    [['generate-client']],
    [['logs']],
  ])(
    'refuses %s when the flag is off',
    async (command) => {
      await installClientSdk();
      state.isEnabled = false;
      const { envelope, exitCode } = await run(command);

      expect(exitCode).toBe(2);
      expect(envelope.error).toMatchObject({
        code: 'INVALID_INPUT',
        hint: expect.stringContaining(
          FeatureFlagKey.IS_WORKSPACE_CONFIGURATION_AS_CODE_ENABLED,
        ),
      });
      expect(syncedManifests.size).toBe(0);
    },
    60_000,
  );

  it.each([
    [['publish'], 'published'],
    [['install'], 'installed'],
    [['uninstall', '--yes'], 'uninstalled'],
  ])('refuses %s', async (command, operation) => {
    const { envelope, exitCode } = await run(command);

    expect(exitCode).toBe(2);
    expect(envelope.error.message).toContain(`it cannot be ${operation}`);
  });

  it('refuses a project that also declares defineApplication', async () => {
    await writeFile(
      join(appPath, 'src/other.config.ts'),
      `import { defineApplication } from 'twenty-sdk/define';
export default defineApplication({
  universalIdentifier: '${GLOBEX.applicationUniversalIdentifier}',
  displayName: 'Other',
});`,
    );

    for (const command of ['build', 'plan']) {
      const { envelope, exitCode } = await run([command]);

      expect(exitCode).not.toBe(0);
      expect(envelope.error.message).toContain(
        'declares more than one application',
      );
    }
  });

  it('reads the exec manifest with the identifier of the target', async () => {
    const manifest = await readExecManifest({
      command: 'app exec',
      arguments: [],
      options: { path: appPath },
      output: createOutput({ command: 'app exec', mode: 'json' }),
      outputMode: 'json',
      signal: new AbortController().signal,
      target: {
        apiUrl: server.url,
        bearerToken: GLOBEX.apiKey,
        credentialKind: 'oauth',
        source: 'environment',
      },
    });

    expect(manifest.applicationUniversalIdentifier).toBe(
      GLOBEX.applicationUniversalIdentifier,
    );
  }, 60_000);

  it('gives no identifier to a project using defineApplication', async () => {
    vi.stubEnv(
      'TWENTY_WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER',
      GLOBEX.applicationUniversalIdentifier,
    );
    await writeFile(
      join(appPath, APPLICATION_PATH),
      `import {
  defineApplication,
  getWorkspaceApplicationUniversalIdentifier,
} from 'twenty-sdk/define';
export default defineApplication({
  universalIdentifier: getWorkspaceApplicationUniversalIdentifier(),
  displayName: 'Ordinary',
});`,
    );
    const { envelope, exitCode } = await run(['build']);

    expect(exitCode).not.toBe(0);
    expect(JSON.stringify(envelope.error)).toContain(
      'The workspace application has no identifier here',
    );
  }, 60_000);
});
