import { Test } from '@nestjs/testing';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const EXA_APPLICATION_ID = 'exa-application-id';
const EXA_FLAG_UNIVERSAL_IDENTIFIER = 'exa-flag';

const ENRICH_LOGIC_FUNCTION = {
  name: 'enrich',
  applicationId: EXA_APPLICATION_ID,
  requiredPermissionFlagUniversalIdentifiers: [EXA_FLAG_UNIVERSAL_IDENTIFIER],
};

const OPEN_LOGIC_FUNCTION = {
  name: 'open',
  applicationId: EXA_APPLICATION_ID,
  requiredPermissionFlagUniversalIdentifiers: [],
};

const userAuthContext = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as unknown as WorkspaceAuthContext;

const buildService = async (
  notGranted: string[],
  {
    isApplicationAuthorized = true,
  }: { isApplicationAuthorized?: boolean } = {},
) => {
  const findPermissionFlagUniversalIdentifiersNotGranted = jest
    .fn()
    .mockResolvedValue(notGranted);
  const applicationDenial = new PermissionsException(
    'denied',
    PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED,
  );

  const testingModule = await Test.createTestingModule({
    providers: [
      LogicFunctionPermissionService,
      {
        provide: SettingPermissionsService,
        useValue: { findPermissionFlagUniversalIdentifiersNotGranted },
      },
      {
        provide: ApplicationAccessService,
        useValue: {
          assertApplicationsAreReachableOrThrow: jest.fn(async () => {
            if (!isApplicationAuthorized) {
              throw applicationDenial;
            }
          }),
          resolveReachableApplications: jest
            .fn()
            .mockResolvedValue(
              isApplicationAuthorized
                ? { type: 'all' }
                : { type: 'some', applicationIds: new Set() },
            ),
        },
      },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: async () => ({
            flatPermissionFlagMaps: {
              byUniversalIdentifier: {
                [EXA_FLAG_UNIVERSAL_IDENTIFIER]: { label: 'Use Exa' },
              },
            },
          }),
        },
      },
    ],
  }).compile();

  return {
    service: testingModule.get(LogicFunctionPermissionService),
    findPermissionFlagUniversalIdentifiersNotGranted,
    applicationDenial,
  };
};

describe('LogicFunctionPermissionService', () => {
  it('names the flags the caller lacks', async () => {
    const { service } = await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);

    await expect(
      service.assertCanInvokeOrThrow({
        authContext: userAuthContext,
        callingApplication: undefined,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).rejects.toMatchObject({
      code: PermissionsExceptionCode.PERMISSION_FLAG_NOT_GRANTED,
      message: expect.stringContaining('Use Exa'),
    });
  });

  it('lets a caller holding every required flag invoke the function', async () => {
    const { service } = await buildService([]);

    await expect(
      service.assertCanInvokeOrThrow({
        authContext: userAuthContext,
        callingApplication: undefined,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).resolves.toBeUndefined();
  });

  it("checks the caller's whole context against the function's application", async () => {
    const { service, findPermissionFlagUniversalIdentifiersNotGranted } =
      await buildService([]);
    const authContext = {
      ...userAuthContext,
      application: { id: EXA_APPLICATION_ID },
    } as unknown as WorkspaceAuthContext;

    await service.assertCanInvokeOrThrow({
      authContext,
      callingApplication: undefined,
      flatLogicFunction: ENRICH_LOGIC_FUNCTION,
    });

    expect(
      findPermissionFlagUniversalIdentifiersNotGranted,
    ).toHaveBeenCalledWith({
      authContext,
      applicationId: EXA_APPLICATION_ID,
      permissionFlagUniversalIdentifiers: [EXA_FLAG_UNIVERSAL_IDENTIFIER],
    });
  });

  it('refuses a function whose application the caller does not reach, before any flag', async () => {
    const {
      service,
      findPermissionFlagUniversalIdentifiersNotGranted,
      applicationDenial,
    } = await buildService([], { isApplicationAuthorized: false });

    await expect(
      service.assertCanInvokeOrThrow({
        authContext: userAuthContext,
        callingApplication: undefined,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).rejects.toBe(applicationDenial);
    expect(
      findPermissionFlagUniversalIdentifiersNotGranted,
    ).not.toHaveBeenCalled();
  });

  it('keeps only the functions the caller can call', async () => {
    const { service, findPermissionFlagUniversalIdentifiersNotGranted } =
      await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);

    findPermissionFlagUniversalIdentifiersNotGranted.mockImplementation(
      async ({ permissionFlagUniversalIdentifiers }) =>
        permissionFlagUniversalIdentifiers,
    );

    await expect(
      service.findInvokableLogicFunctions({
        authContext: userAuthContext,
        callingApplication: undefined,
        flatLogicFunctions: [ENRICH_LOGIC_FUNCTION, OPEN_LOGIC_FUNCTION],
      }),
    ).resolves.toEqual([OPEN_LOGIC_FUNCTION]);
  });

  it('keeps no function of an application the caller does not reach', async () => {
    const { service } = await buildService([], {
      isApplicationAuthorized: false,
    });

    await expect(
      service.findInvokableLogicFunctions({
        authContext: userAuthContext,
        callingApplication: undefined,
        flatLogicFunctions: [ENRICH_LOGIC_FUNCTION],
      }),
    ).resolves.toEqual([]);
  });
});
