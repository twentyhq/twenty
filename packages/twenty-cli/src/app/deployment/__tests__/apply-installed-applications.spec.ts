import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { readGraphqlRequest } from '@/__tests__/utils/read-graphql-request';
import {
  type RecordedRequest,
  sendJson,
  startTestServer,
} from '@/__tests__/utils/start-test-server';
import { applyAppBuild } from '@/app/deployment/apply-app-build';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { type TargetCommandContext } from '@/catalog/types/target-command-context.type';

vi.mock('@/app/deployment/constants/app-apply.constant', () => ({
  APP_APPLY: {
    UPLOAD_CONCURRENCY: 1,
    UPLOAD_TIMEOUT_MILLISECONDS: 5_000,
    SYNC_TIMEOUT_MILLISECONDS: 5_000,
    JOB_POLL_INTERVAL_MILLISECONDS: 1,
    JOB_TIMEOUT_MILLISECONDS: 5_000,
    DEFERRED_OPERATIONS_POLL_INTERVAL_MILLISECONDS: 1,
    DEFERRED_OPERATIONS_TIMEOUT_MILLISECONDS: 5_000,
  },
}));

const CUSTOM_APPLICATION_ID = '6a0c9d8e-8f5f-4c43-9b8e-0e1f2a3b4c5d';
const BILLING_ID = 'e7b1c2d3-0001-4000-a000-000000000001';
const CALLS_ID = 'e7b1c2d3-0002-4000-a000-000000000002';
const LEGACY_ID = 'e7b1c2d3-0003-4000-a000-000000000003';

const INSTALL = {
  type: 'INSTALL',
  universalIdentifier: BILLING_ID,
  name: 'Billing',
  currentVersion: null,
  targetVersion: '1.2.0',
  requestedCapabilities: ['HTTP'],
  requestedIframeMediaPermissions: [],
};
const UPGRADE = {
  type: 'UPGRADE',
  universalIdentifier: CALLS_ID,
  name: 'Calls',
  currentVersion: '1.0.0',
  targetVersion: '2.0.0',
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
};
const ENABLE_AUTO_UPGRADE = {
  ...UPGRADE,
  type: 'ENABLE_AUTO_UPGRADE',
  targetVersion: null,
};
const UNINSTALL = {
  type: 'UNINSTALL',
  universalIdentifier: LEGACY_ID,
  name: 'Legacy',
  currentVersion: '0.9.0',
  targetVersion: null,
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
};
const OBJECT_DELETION = {
  type: 'delete',
  metadataName: 'objectMetadata',
  universalIdentifier: 'object-id',
  flatEntity: { nameSingular: 'invoice' },
};

const CREATION = {
  type: 'create',
  metadataName: 'objectMetadata',
  flatEntity: { nameSingular: 'quote' },
};

const APPLIED = {
  state: 'COMPLETED',
  step: 'METADATA_SYNC',
  appliedActions: [CREATION],
};

type ServerState = {
  changes: unknown[];
  previewError: string | undefined;
  previewActions: unknown[];
  // The statuses each triggered job goes through
  jobs: Record<string, unknown>[][];
  startError: string | undefined;
  isChangesQueryUnsupported: boolean;
  customApplicationId: string;
};

const INITIAL_STATE: ServerState = {
  changes: [],
  previewError: undefined,
  previewActions: [],
  jobs: [[APPLIED]],
  startError: undefined,
  isChangesQueryUnsupported: false,
  customApplicationId: CUSTOM_APPLICATION_ID,
};

const state: ServerState = { ...INITIAL_STATE };

const OPERATIONS = [
  ['currentWorkspace', 'workspace'],
  ['findInstalledApplicationChanges', 'changes'],
  ['triggerApplyApplication', 'start'],
  ['findApplyApplicationJobStatus', 'status'],
  ['findApplicationPendingDeferredOperationCount', 'deferred-operations'],
  ['createDevelopmentApplication', 'installation'],
  ['findApplicationFiles', 'application-files'],
  ['syncApplication', 'sync'],
] as const;

const describeRequest = (request: RecordedRequest) => {
  const { query, arguments: variables } = readGraphqlRequest(request);
  const operation =
    variables.dryRun === true
      ? 'preview'
      : OPERATIONS.find(([field]) => query.includes(field))?.[1];

  return { operation, variables };
};

const graphqlError = (message: string) => ({
  data: null,
  errors: [{ message, extensions: { code: 'BAD_USER_INPUT' } }],
});

const server = await startTestServer((request, response) => {
  const { operation, variables } = describeRequest(request);
  const respond = (body: unknown) => sendJson(response, 200, body);

  switch (operation) {
    case 'workspace':
      return respond({
        data: {
          currentWorkspace: {
            id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
            workspaceCustomApplication: {
              universalIdentifier: state.customApplicationId,
            },
          },
        },
      });
    case 'preview':
      return respond(
        state.previewError === undefined
          ? {
              data: {
                syncApplication: {
                  applicationUniversalIdentifier: CUSTOM_APPLICATION_ID,
                  actions: state.previewActions,
                },
              },
            }
          : graphqlError(state.previewError),
      );
    case 'changes':
      return respond(
        state.isChangesQueryUnsupported
          ? graphqlError(
              'Cannot query field "findInstalledApplicationChanges" on type "Query".',
            )
          : { data: { findInstalledApplicationChanges: state.changes } },
      );
    case 'start':
      return respond(
        state.startError === undefined
          ? {
              data: {
                triggerApplyApplication: { jobId: `job-${state.jobs.length}` },
              },
            }
          : graphqlError(state.startError),
      );
    case 'status': {
      const [statuses] = state.jobs;
      const status = statuses.shift();

      if (statuses.length === 0) {
        state.jobs = state.jobs.slice(1);
      }

      return respond({
        data: {
          findApplyApplicationJobStatus: {
            jobId: variables.jobId,
            appliedApplicationChanges: [],
            unapprovedUninstalls: [],
            unapprovedActions: [],
            ...status,
          },
        },
      });
    }
    case 'deferred-operations':
      return respond({
        data: { findApplicationPendingDeferredOperationCount: 0 },
      });
    case 'installation':
      return respond({
        data: {
          createDevelopmentApplication: {
            id: 'application-id',
            universalIdentifier: CUSTOM_APPLICATION_ID,
          },
        },
      });
    case 'application-files':
      return respond({ data: { findApplicationFiles: [] } });
    case 'sync':
      return respond({
        data: {
          syncApplication: {
            applicationUniversalIdentifier: CUSTOM_APPLICATION_ID,
            actions: [],
          },
        },
      });
    default:
      return sendJson(response, 400, { errors: [{ message: 'Unexpected' }] });
  }
});

const operations = () =>
  server.requests.map((request) => describeRequest(request).operation);

const startRequests = () =>
  server.requests
    .map(describeRequest)
    .filter(({ operation }) => operation === 'start')
    .map(({ variables }) => variables);

const buildWith = (
  installedApplications: ToolingBuild['installedApplications'],
): ToolingBuild => ({
  buildId: 'build',
  contentHash: 'build',
  directory: '/app/.twenty/cli/snapshots/build/files',
  application: {
    name: 'custom',
    displayName: 'Custom',
    universalIdentifier: CUSTOM_APPLICATION_ID,
  },
  manifest: {
    application: { universalIdentifier: CUSTOM_APPLICATION_ID },
  },
  installedApplications,
  manifestFormat: 'twenty-application',
  files: [],
});

const warn = vi.fn();
const progress = vi.fn();

const apply = ({
  installedApplications = [
    { universalIdentifier: BILLING_ID, name: 'Billing', version: '1.2.0' },
    { universalIdentifier: CALLS_ID },
  ],
  inferDeletionFromMissingEntities,
  isDeletionApproved = false,
  shouldApplyInServerJob = true,
}: {
  installedApplications?: ToolingBuild['installedApplications'] | null;
  inferDeletionFromMissingEntities?: boolean;
  isDeletionApproved?: boolean;
  shouldApplyInServerJob?: boolean;
} = {}) => {
  const context: TargetCommandContext = {
    command: 'app apply',
    arguments: [],
    options: {},
    outputMode: 'json',
    signal: new AbortController().signal,
    target: {
      apiUrl: server.url,
      bearerToken: 'test',
      credentialKind: 'apiKey',
      source: 'environment',
    },
    output: {
      event: vi.fn(),
      progress,
      warn,
      succeed: vi.fn(),
      fail: vi.fn(),
    },
  };

  return applyAppBuild({
    build: buildWith(installedApplications ?? undefined),
    appPath: '/app',
    context,
    inferDeletionFromMissingEntities,
    isCreationApproved: false,
    isDeletionApproved,
    shouldApplyInServerJob,
  });
};

describe('apply installed applications', () => {
  beforeEach(() => {
    Object.assign(state, structuredClone(INITIAL_STATE));
    server.requests.length = 0;
    warn.mockReset();
    progress.mockReset();
  });

  afterEach(() => vi.restoreAllMocks());
  afterAll(() => server.close());

  it('hands every change to one server job and reports what it did', async () => {
    state.changes = [INSTALL, UPGRADE, ENABLE_AUTO_UPGRADE, UNINSTALL];
    state.jobs = [
      [
        { state: 'WAITING' },
        {
          state: 'ACTIVE',
          step: 'APPLICATION_INSTALLS',
          currentApplicationChange: INSTALL,
          progress: 40,
        },
        {
          state: 'ACTIVE',
          step: 'METADATA_SYNC',
          appliedApplicationChanges: [INSTALL, UPGRADE, ENABLE_AUTO_UPGRADE],
        },
        {
          ...APPLIED,
          step: 'APPLICATION_UNINSTALLS',
          currentApplicationChange: UNINSTALL,
          appliedApplicationChanges: state.changes,
        },
      ],
    ];

    const result = await apply({
      inferDeletionFromMissingEntities: true,
      isDeletionApproved: true,
    });

    expect(operations()).toEqual([
      'workspace',
      'preview',
      'changes',
      'installation',
      'application-files',
      'start',
      'status',
      'status',
      'status',
      'status',
      'deferred-operations',
    ]);
    expect(result.completedPhases).toEqual([
      'build',
      'preview',
      'installation',
      'upload',
      'applicationInstalls',
      'sync',
      'applicationUninstalls',
      'deferredOperations',
    ]);
    expect(result.appliedApplicationChanges).toEqual(state.changes);
    expect(result.appliedActions).toEqual([CREATION]);
    expect(progress).toHaveBeenCalledWith({
      message: 'Installing Billing…',
      percentage: 40,
    });
  });

  it('sends the declared versions next to the manifest, to compare and to apply', async () => {
    await apply();

    const manifest = {
      application: { universalIdentifier: CUSTOM_APPLICATION_ID },
    };
    const installedApplications = [
      { universalIdentifier: BILLING_ID, version: '1.2.0' },
      { universalIdentifier: CALLS_ID },
    ];

    expect(
      server.requests
        .map(describeRequest)
        .find(({ operation }) => operation === 'changes')?.variables,
    ).toEqual({
      universalIdentifier: CUSTOM_APPLICATION_ID,
      installedApplications,
      manifest,
    });
    expect(startRequests()).toEqual([
      {
        manifest,
        installedApplications,
        approvedDeletionUniversalIdentifiers: [],
      },
    ]);
  });

  it('sends the uninstalls and the deletions that were approved', async () => {
    state.changes = [INSTALL, UNINSTALL];
    state.previewActions = [OBJECT_DELETION, CREATION];

    await apply({
      inferDeletionFromMissingEntities: true,
      isDeletionApproved: true,
    });

    expect(startRequests()).toEqual([
      expect.objectContaining({
        inferDeletionFromMissingEntities: true,
        approvedDeletionUniversalIdentifiers: [LEGACY_ID, 'object-id'],
      }),
    ]);
  });

  it('refuses an uninstall that is not approved before starting the job', async () => {
    state.changes = [INSTALL, UNINSTALL];
    state.previewActions = [OBJECT_DELETION];

    await expect(
      apply({ inferDeletionFromMissingEntities: true }),
    ).rejects.toMatchObject({
      code: 'CONFIRMATION_REQUIRED',
      message:
        'The plan includes 1 object or field deletion that permanently deletes stored data and 1 application uninstall that permanently deletes its data.',
      details: { phase: 'confirmation', outcome: 'not-started' },
    });
    expect(operations()).toEqual(['workspace', 'preview', 'changes']);
  });

  it('starts another job once the deletions the first one found are approved', async () => {
    state.changes = [INSTALL];
    state.previewError = 'Object not found';
    state.jobs = [
      [
        {
          state: 'COMPLETED',
          step: 'METADATA_SYNC',
          appliedApplicationChanges: [INSTALL],
          unapprovedActions: [OBJECT_DELETION],
        },
      ],
      [{ ...APPLIED, appliedApplicationChanges: [UPGRADE] }],
    ];

    const result = await apply({ isDeletionApproved: true });

    expect(
      startRequests().map(
        ({ approvedDeletionUniversalIdentifiers }) =>
          approvedDeletionUniversalIdentifiers,
      ),
    ).toEqual([[], ['object-id']]);
    expect(result.appliedApplicationChanges).toEqual([INSTALL, UPGRADE]);
    expect(result.appliedActions).toEqual([CREATION]);
  });

  it.each([
    { title: 'a deletion', found: { unapprovedActions: [OBJECT_DELETION] } },
    { title: 'an uninstall', found: { unapprovedUninstalls: [UNINSTALL] } },
  ])(
    'stops when the job finds $title that is not approved',
    async ({ found }) => {
      state.changes = [INSTALL];
      state.previewError = 'Object not found';
      state.jobs = [
        [
          {
            state: 'COMPLETED',
            step: 'METADATA_SYNC',
            appliedApplicationChanges: [INSTALL],
            ...found,
          },
        ],
      ];

      await expect(apply()).rejects.toMatchObject({
        code: 'CONFIRMATION_REQUIRED',
        details: {
          phase: 'confirmation',
          outcome: 'partial',
          applicationChanges: [INSTALL],
        },
      });
      expect(startRequests()).toHaveLength(1);
    },
  );

  it('names the application the job failed on and keeps what was installed', async () => {
    state.changes = [INSTALL, UPGRADE];
    state.jobs = [
      [
        {
          state: 'FAILED',
          failedReason: 'The package is broken',
          step: 'APPLICATION_INSTALLS',
          currentApplicationChange: UPGRADE,
          appliedApplicationChanges: [INSTALL],
        },
      ],
    ];

    await expect(apply()).rejects.toMatchObject({
      code: 'APPLY_FAILED',
      message: 'Could not upgrade Calls: The package is broken',
      details: {
        phase: 'applicationInstalls',
        universalIdentifier: CALLS_ID,
        applicationChanges: [INSTALL],
      },
    });
  });

  it('reports the validation errors of the sync', async () => {
    state.jobs = [
      [
        {
          state: 'FAILED',
          failedReason: 'Validation errors:\n[objectMetadata] Name is taken',
          step: 'METADATA_SYNC',
          appliedApplicationChanges: [INSTALL],
        },
      ],
    ];

    await expect(apply()).rejects.toMatchObject({
      message: 'Validation errors:\n[objectMetadata] Name is taken',
      details: { phase: 'sync', applicationChanges: [INSTALL] },
    });
  });

  it('reports a failing uninstall once the app is applied', async () => {
    state.changes = [UNINSTALL];
    state.jobs = [
      [
        {
          state: 'FAILED',
          failedReason: 'The hook is broken',
          step: 'APPLICATION_UNINSTALLS',
          currentApplicationChange: UNINSTALL,
          appliedActions: [],
        },
      ],
    ];

    await expect(
      apply({
        inferDeletionFromMissingEntities: true,
        isDeletionApproved: true,
      }),
    ).rejects.toMatchObject({
      message: 'Could not uninstall Legacy: The hook is broken',
      hint: expect.stringContaining('twenty app apply --prune'),
      details: {
        phase: 'applicationUninstalls',
        outcome: 'partial',
        completedPhases: expect.arrayContaining(['sync']),
      },
    });
  });

  it('reports that nothing started when the server refuses the job', async () => {
    state.startError = 'This application is already being applied.';

    await expect(apply()).rejects.toMatchObject({
      message: 'This application is already being applied.',
      details: { phase: 'start', outcome: 'not-started' },
    });
    expect(operations()).not.toContain('sync');
  });

  it('reports the metadata error when no install can explain it', async () => {
    state.changes = [UNINSTALL, ENABLE_AUTO_UPGRADE];
    state.previewError = 'Object not found';

    await expect(
      apply({
        inferDeletionFromMissingEntities: true,
        isDeletionApproved: true,
      }),
    ).rejects.toMatchObject({
      code: 'GRAPHQL_ERROR',
      message: 'Object not found',
      details: { phase: 'preview', outcome: 'not-started' },
    });
    expect(operations()).toEqual(['workspace', 'preview', 'changes']);
  });

  it('does not compare applications when none is declared and nothing is pruned', async () => {
    await apply({ installedApplications: [] });

    expect(operations()).not.toContain('changes');
  });

  it('compares applications when none is declared and deletions are requested', async () => {
    await apply({
      installedApplications: [],
      inferDeletionFromMissingEntities: true,
    });

    expect(operations()).toContain('changes');
  });

  it('sends no installed applications when the build has none', async () => {
    await apply({
      installedApplications: null,
      inferDeletionFromMissingEntities: true,
      isDeletionApproved: true,
    });

    expect(operations()).not.toContain('changes');
    expect(startRequests()).toEqual([
      expect.not.objectContaining({ installedApplications: expect.anything() }),
    ]);
  });

  it('refuses the installed applications of an app that is not the workspace custom one before anything else', async () => {
    state.customApplicationId = BILLING_ID;

    await expect(apply()).rejects.toThrow(
      /only the workspace custom app can do/,
    );
    expect(operations()).toEqual(['workspace']);
  });

  it('warns and syncs the metadata on a server without installed applications or apply jobs', async () => {
    state.isChangesQueryUnsupported = true;
    state.startError =
      'Cannot query field "triggerApplyApplication" on type "Mutation".';

    const result = await apply();

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INSTALLED_APPLICATIONS_UNSUPPORTED' }),
    );
    expect(operations()).toContain('sync');
    expect(result.completedPhases).toContain('sync');
  });

  it('syncs directly and only warns about application changes outside of app apply', async () => {
    state.changes = [INSTALL, UNINSTALL];

    const result = await apply({ shouldApplyInServerJob: false });

    expect(operations()).toEqual([
      'workspace',
      'preview',
      'changes',
      'installation',
      'application-files',
      'sync',
    ]);
    expect(warn).toHaveBeenCalledWith({
      code: 'APPLICATION_CHANGES_NOT_APPLIED',
      message: expect.stringContaining('Billing, Legacy. Run twenty app apply'),
    });
    expect(result.appliedApplicationChanges).toEqual([]);
  });

  it('refuses to sync metadata that needs an application outside of app apply', async () => {
    state.changes = [INSTALL];
    state.previewError = 'Object not found';

    await expect(
      apply({ shouldApplyInServerJob: false }),
    ).rejects.toMatchObject({
      message: 'Object not found',
      hint: expect.stringContaining('twenty app apply'),
      details: { phase: 'preview', outcome: 'not-started' },
    });
  });
});
