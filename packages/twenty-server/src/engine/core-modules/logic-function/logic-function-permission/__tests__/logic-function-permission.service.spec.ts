import { Test } from '@nestjs/testing';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const EXA_APPLICATION_ID = 'exa-application-id';
const EXA_FLAG_UNIVERSAL_IDENTIFIER = 'exa-flag';

const ENRICH_LOGIC_FUNCTION = {
  applicationId: EXA_APPLICATION_ID,
  requiredPermissionFlagUniversalIdentifiers: [EXA_FLAG_UNIVERSAL_IDENTIFIER],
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
          isApplicationAuthorized: jest
            .fn()
            .mockResolvedValue(isApplicationAuthorized),
          findUnauthorizedApplicationIds: jest
            .fn()
            .mockResolvedValue(
              new Set(isApplicationAuthorized ? [] : [EXA_APPLICATION_ID]),
            ),
        },
      },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: async () => ({
            flatApplicationMaps: {
              byId: { [EXA_APPLICATION_ID]: { name: 'Exa' } },
            },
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
  };
};

describe('LogicFunctionPermissionService', () => {
  it('names the flags the caller lacks', async () => {
    const { service } = await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);

    await expect(
      service.findAccessDenial({
        workspaceId: WORKSPACE_ID,
        authContext: userAuthContext,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).resolves.toEqual({
      type: 'permissionFlagsNotGranted',
      permissionFlagLabels: ['Use Exa'],
    });
  });

  it('asks nothing of a function that requires no flag', async () => {
    const { service, findPermissionFlagUniversalIdentifiersNotGranted } =
      await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);

    await expect(
      service.findAccessDenial({
        workspaceId: WORKSPACE_ID,
        authContext: userAuthContext,
        flatLogicFunction: {
          applicationId: EXA_APPLICATION_ID,
          requiredPermissionFlagUniversalIdentifiers: null,
        },
      }),
    ).resolves.toBeUndefined();
    expect(
      findPermissionFlagUniversalIdentifiersNotGranted,
    ).not.toHaveBeenCalled();
  });

  it("exempts the function's own application token", async () => {
    const { service } = await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);

    await expect(
      service.findAccessDenial({
        workspaceId: WORKSPACE_ID,
        authContext: {
          type: 'application',
          workspace: { id: WORKSPACE_ID },
          application: { id: EXA_APPLICATION_ID },
        } as unknown as WorkspaceAuthContext,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).resolves.toBeUndefined();
  });

  it("checks an agent acting through the function's own application token", async () => {
    const { service, findPermissionFlagUniversalIdentifiersNotGranted } =
      await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);
    const agentAuthContext = {
      type: 'application',
      workspace: { id: WORKSPACE_ID },
      application: { id: EXA_APPLICATION_ID },
      agentId: 'agent-id',
    } as unknown as WorkspaceAuthContext;

    await expect(
      service.findAccessDenial({
        workspaceId: WORKSPACE_ID,
        authContext: agentAuthContext,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).resolves.toEqual({
      type: 'permissionFlagsNotGranted',
      permissionFlagLabels: ['Use Exa'],
    });
    expect(
      findPermissionFlagUniversalIdentifiersNotGranted,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ authContext: agentAuthContext }),
    );
  });

  it("checks a user calling through the function's own application without that application's role", async () => {
    const { service, findPermissionFlagUniversalIdentifiersNotGranted } =
      await buildService([]);

    await service.findAccessDenial({
      workspaceId: WORKSPACE_ID,
      authContext: {
        ...userAuthContext,
        application: { id: EXA_APPLICATION_ID },
      } as unknown as WorkspaceAuthContext,
      flatLogicFunction: ENRICH_LOGIC_FUNCTION,
    });

    expect(
      findPermissionFlagUniversalIdentifiersNotGranted,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        authContext: expect.objectContaining({ application: undefined }),
      }),
    );
  });

  it('refuses a function whose application the caller is not authorized for, before any flag', async () => {
    const { service, findPermissionFlagUniversalIdentifiersNotGranted } =
      await buildService([], { isApplicationAuthorized: false });

    await expect(
      service.findAccessDenial({
        workspaceId: WORKSPACE_ID,
        authContext: userAuthContext,
        flatLogicFunction: ENRICH_LOGIC_FUNCTION,
      }),
    ).resolves.toEqual({
      type: 'applicationNotAuthorized',
      applicationName: 'Exa',
    });
    expect(
      findPermissionFlagUniversalIdentifiersNotGranted,
    ).not.toHaveBeenCalled();
  });

  it('keeps only the functions the caller can call', async () => {
    const { service } = await buildService([EXA_FLAG_UNIVERSAL_IDENTIFIER]);
    const openLogicFunction = {
      applicationId: EXA_APPLICATION_ID,
      requiredPermissionFlagUniversalIdentifiers: null,
    };

    await expect(
      service.findGrantedLogicFunctions({
        workspaceId: WORKSPACE_ID,
        authContext: userAuthContext,
        flatLogicFunctions: [ENRICH_LOGIC_FUNCTION, openLogicFunction],
      }),
    ).resolves.toEqual([openLogicFunction]);
  });

  it('keeps no function of an application the caller is not authorized for', async () => {
    const { service } = await buildService([], {
      isApplicationAuthorized: false,
    });

    await expect(
      service.findGrantedLogicFunctions({
        workspaceId: WORKSPACE_ID,
        authContext: userAuthContext,
        flatLogicFunctions: [ENRICH_LOGIC_FUNCTION],
      }),
    ).resolves.toEqual([]);
  });
});
