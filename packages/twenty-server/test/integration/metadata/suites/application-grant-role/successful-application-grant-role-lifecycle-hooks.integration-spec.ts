import { randomUUID } from 'node:crypto';

import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import { buildGrantApprovalManifest } from 'test/integration/metadata/suites/application-grant-role/utils/build-grant-approval-manifest.util';
import { findApplicationIdByUniversalIdentifier } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { ApplicationLifecycleHookJob } from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/application-lifecycle-hook.job';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();
const POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER = randomUUID();
const POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  randomUUID();

const NOTHING_REQUESTED: GrantApprovalRoleRequest = {
  recordsPermissions: { objects: [] },
};
const COMPANY_READ_REQUESTED: GrantApprovalRoleRequest = {
  recordsPermissions: {
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
        canReadAllRecords: true,
      },
    ],
  },
};

const buildHookLogicFunction = (
  universalIdentifier: string,
  name: string,
): Manifest['logicFunctions'][number] => ({
  universalIdentifier,
  name,
  handlerName: 'handler',
  sourceHandlerPath: `src/${name}.ts`,
  builtHandlerPath: `dist/${name}.mjs`,
  builtHandlerChecksum: `checksum-${name}`,
});

const installVersion = async ({
  version,
  request,
}: {
  version: string;
  request: GrantApprovalRoleRequest;
}) => {
  const manifest = buildGrantApprovalManifest({
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    requestedRoleUniversalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
    request,
  });

  const tarball = await createAppTarball({
    'manifest.json': JSON.stringify({
      ...manifest,
      application: {
        ...manifest.application,
        postInstallLogicFunction: {
          universalIdentifier: POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
          shouldRunOnVersionUpgrade: true,
        },
        postPermissionsApprovalLogicFunction: {
          universalIdentifier:
            POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        },
      },
      logicFunctions: [
        buildHookLogicFunction(
          POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
          'post-install',
        ),
        buildHookLogicFunction(
          POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
          'post-permissions-approval',
        ),
      ],
    } satisfies Manifest),
    'package.json': JSON.stringify({
      name: `test-application-grant-lifecycle-hooks-${APPLICATION_UNIVERSAL_IDENTIFIER}`,
      version,
    }),
    'dist/post-install.mjs': 'export const handler = async () => {};',
    'dist/post-permissions-approval.mjs':
      'export const handler = async () => {};',
  });

  const { errors: uploadErrors } = await uploadAppTarball({
    tarballBuffer: tarball,
    universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  });

  expect(uploadErrors).toBeUndefined();

  const { errors: installErrors } = await installApplication({
    input: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER, version },
    expectToFail: false,
  });

  expect(installErrors).toBeUndefined();
};

const findLogicFunctionId = async (universalIdentifier: string) => {
  const [logicFunction] = await globalThis.testDataSource.query(
    `SELECT id FROM core."logicFunction"
     WHERE "universalIdentifier" = $1 AND "workspaceId" = $2 AND "deletedAt" IS NULL`,
    [universalIdentifier, SEED_APPLE_WORKSPACE_ID],
  );

  return logicFunction.id as string;
};

describe('Application lifecycle hooks around a grant approval', () => {
  let applicationId: string;
  let enqueueSpy: jest.SpyInstance;

  const findEnqueuedHookPayload = async (universalIdentifier: string) => {
    const logicFunctionId = await findLogicFunctionId(universalIdentifier);

    return enqueueSpy.mock.calls
      .filter(
        ([jobName, data]) =>
          jobName === ApplicationLifecycleHookJob.name &&
          data.logicFunctionId === logicFunctionId,
      )
      .map(([, data]) => data.payload);
  };

  beforeAll(async () => {
    jest.useRealTimers();

    await setApplicationGrantApprovalEnabled(true);

    const lifecycleHookQueue = global.app.get<MessageQueueService>(
      getQueueToken(MessageQueue.applicationLifecycleHookQueue),
      { strict: false },
    );

    enqueueSpy = jest
      .spyOn(lifecycleHookQueue, 'add')
      .mockResolvedValue(undefined);

    await installVersion({ version: '1.0.0', request: NOTHING_REQUESTED });

    applicationId = (await findApplicationIdByUniversalIdentifier({
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    }))!;
  });

  beforeEach(() => {
    enqueueSpy.mockClear();
  });

  afterAll(async () => {
    enqueueSpy.mockRestore();

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await setApplicationGrantApprovalEnabled(false);

    jest.useFakeTimers();
  });

  it('tells the post-install hook of an upgrade that its wider access is pending', async () => {
    await installVersion({ version: '2.0.0', request: COMPANY_READ_REQUESTED });

    expect(
      await findEnqueuedHookPayload(
        POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      ),
    ).toEqual([
      {
        previousVersion: '1.0.0',
        newVersion: '2.0.0',
        hasPendingPermissions: true,
      },
    ]);
    expect(
      await findEnqueuedHookPayload(
        POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      ),
    ).toEqual([]);
  });

  it('enqueues the post-permissions-approval hook with the approved version and permissions', async () => {
    const { errors } = await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '2.0.0',
    });

    expect(errors).toBeUndefined();
    expect(
      await findEnqueuedHookPayload(
        POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      ),
    ).toEqual([
      {
        approvedVersion: '2.0.0',
        approvedPermissions: {
          recordsPermissions: {
            allRecords: [],
            objects: [
              {
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.company.universalIdentifier,
                recordsPermissions: ['CAN_READ_ALL_RECORDS'],
              },
            ],
          },
          settings: [],
          permissionFlagUniversalIdentifiers: [],
        },
      },
    ]);
  });

  it('tells the post-install hook of an upgrade with nothing pending that its access is in place', async () => {
    await installVersion({ version: '3.0.0', request: COMPANY_READ_REQUESTED });

    expect(
      await findEnqueuedHookPayload(
        POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      ),
    ).toEqual([
      {
        previousVersion: '2.0.0',
        newVersion: '3.0.0',
        hasPendingPermissions: false,
      },
    ]);
  });
});
