import { randomUUID } from 'node:crypto';

import { approveApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/approve-application-pending-permissions.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();
const POST_INSTALL_UNIVERSAL_IDENTIFIER = randomUUID();
const PERMISSIONS_APPROVAL_UNIVERSAL_IDENTIFIER = randomUUID();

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

const buildHookLogicFunction = ({
  universalIdentifier,
  name,
}: {
  universalIdentifier: string;
  name: string;
}): Manifest['logicFunctions'][number] => ({
  universalIdentifier,
  name,
  handlerName: 'handler',
  sourceHandlerPath: `src/${name}.ts`,
  builtHandlerPath: `dist/${name}.mjs`,
  builtHandlerChecksum: `checksum-${name}`,
});

const installVersionWithHooks = async ({
  version,
  request,
}: {
  version: string;
  request: GrantApprovalRoleRequest;
}) => {
  const applicationId = await installGrantApprovalApplicationVersion({
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    requestedRoleUniversalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
    version,
    request,
    logicFunctions: [
      buildHookLogicFunction({
        universalIdentifier: POST_INSTALL_UNIVERSAL_IDENTIFIER,
        name: 'post-install',
      }),
      buildHookLogicFunction({
        universalIdentifier: PERMISSIONS_APPROVAL_UNIVERSAL_IDENTIFIER,
        name: 'permissions-approval',
      }),
    ],
    applicationOverrides: {
      postInstallLogicFunction: {
        universalIdentifier: POST_INSTALL_UNIVERSAL_IDENTIFIER,
        shouldRunOnVersionUpgrade: true,
      },
      permissionsApprovalLogicFunction: {
        universalIdentifier: PERMISSIONS_APPROVAL_UNIVERSAL_IDENTIFIER,
      },
    },
  });

  await waitForAllJobsToFinish();

  return applicationId;
};

describe('Application lifecycle hooks around a grant approval', () => {
  let applicationId: string;
  let executeSpy: jest.SpyInstance;

  const executedPayloads = () =>
    executeSpy.mock.calls.map(([{ payload }]) => payload);

  beforeAll(async () => {
    jest.useRealTimers();

    await setApplicationGrantApprovalEnabled(true);

    executeSpy = jest
      .spyOn(
        getAppProviderByClassName<LogicFunctionExecutorService>(
          'LogicFunctionExecutorService',
        ),
        'execute',
      )
      .mockResolvedValue({
        data: {},
        duration: 1,
        billedDurationMs: 1,
        logs: '',
        status: LogicFunctionExecutionStatus.SUCCESS,
      });

    applicationId = await installVersionWithHooks({
      version: '1.0.0',
      request: NOTHING_REQUESTED,
    });
  });

  beforeEach(() => {
    executeSpy.mockClear();
  });

  afterAll(async () => {
    executeSpy.mockRestore();

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await setApplicationGrantApprovalEnabled(false);

    jest.useFakeTimers();
  });

  it('tells the post-install hook of an upgrade that its wider access is pending', async () => {
    await installVersionWithHooks({
      version: '2.0.0',
      request: COMPANY_READ_REQUESTED,
    });

    expect(executedPayloads()).toEqual([
      {
        previousVersion: '1.0.0',
        newVersion: '2.0.0',
        hasPendingPermissions: true,
      },
    ]);
  });

  it('runs the permissions approval hook with what the approval added', async () => {
    const { errors } = await approveApplicationPendingPermissions({
      applicationId,
      applicationVersion: '2.0.0',
    });

    expect(errors).toBeUndefined();

    await waitForAllJobsToFinish();

    expect(executedPayloads()).toEqual([
      {
        approvedVersion: '2.0.0',
        approvedPermissions: {
          recordsPermissions: {
            canReadAllRecords: false,
            canCreateAllRecords: false,
            canUpdateAllRecords: false,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
            objects: [
              {
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.company.universalIdentifier,
                canReadAllRecords: true,
                canCreateAllRecords: false,
                canUpdateAllRecords: false,
                canSoftDeleteAllRecords: false,
                canDestroyAllRecords: false,
              },
            ],
          },
          canUpdateAllSettings: false,
          canAccessAllTools: false,
          canAccessAllAgentChatChannels: false,
          permissionFlagUniversalIdentifiers: [],
        },
      },
    ]);
  });

  it('tells the post-install hook of an upgrade with nothing pending that its access is in place', async () => {
    await installVersionWithHooks({
      version: '3.0.0',
      request: COMPANY_READ_REQUESTED,
    });

    expect(executedPayloads()).toEqual([
      {
        previousVersion: '2.0.0',
        newVersion: '3.0.0',
        hasPendingPermissions: false,
      },
    ]);
  });
});
