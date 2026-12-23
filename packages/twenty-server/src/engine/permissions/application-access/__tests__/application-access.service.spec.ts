import { Test } from '@nestjs/testing';

import {
  type RoleAccess,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';

import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const EXA_APPLICATION_ID = 'exa-application-id';
const CUSTOM_APPLICATION_ID = 'custom-application-id';
const STANDARD_APPLICATION_ID = 'standard-application-id';
const ALL_APPLICATION_IDS = [
  EXA_APPLICATION_ID,
  CUSTOM_APPLICATION_ID,
  STANDARD_APPLICATION_ID,
];

const userAuthContext = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as unknown as WorkspaceAuthContext;

const buildRoleAccess = (overrides: Partial<RoleAccess> = {}): RoleAccess => ({
  ...MISSING_ROLE_ACCESS,
  ...overrides,
});

const ALL_APPLICATIONS = buildRoleAccess({ canAccessAllApplications: true });
const NO_APPLICATION = buildRoleAccess();
const EXA_ONLY = buildRoleAccess({
  applicationAccessByUniversalIdentifier: {
    exa: { canAccessApplication: true, canAccessAllPermissionFlags: false },
  },
});

const callerWith = (
  roleAccesses: Omit<
    Extract<CallerRoleAccesses, { type: 'roles' }>,
    'type' | 'limitingRoleAccesses'
  > & { limitingRoleAccesses?: RoleAccess[] },
): CallerRoleAccesses => ({
  type: 'roles',
  limitingRoleAccesses: [],
  ...roleAccesses,
});

const buildService = async (callerRoleAccesses: CallerRoleAccesses) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      ApplicationAccessService,
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: async () => ({
            flatApplicationMaps: {
              byId: {
                [EXA_APPLICATION_ID]: {
                  id: EXA_APPLICATION_ID,
                  name: 'Exa',
                  universalIdentifier: 'exa',
                  deletedAt: null,
                },
                [CUSTOM_APPLICATION_ID]: {
                  id: CUSTOM_APPLICATION_ID,
                  universalIdentifier: 'custom',
                  deletedAt: null,
                },
                [STANDARD_APPLICATION_ID]: {
                  id: STANDARD_APPLICATION_ID,
                  universalIdentifier:
                    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
                  deletedAt: null,
                },
              },
            },
          }),
        },
      },
      {
        provide: ApplicationGrantRoleLookupService,
        useValue: {
          findWorkspaceCustomApplicationIdOrThrow: async () =>
            CUSTOM_APPLICATION_ID,
        },
      },
      {
        provide: PrincipalPermissionsReadService,
        useValue: {
          resolveCallerRoleAccesses: async () => callerRoleAccesses,
          resolveUserWorkspaceCallerRoleAccesses: async () =>
            callerRoleAccesses,
        },
      },
    ],
  }).compile();

  return testingModule.get(ApplicationAccessService);
};

const findUnauthorized = async (
  callerRoleAccesses: CallerRoleAccesses,
  authContext: WorkspaceAuthContext = userAuthContext,
) => {
  const service = await buildService(callerRoleAccesses);

  return [
    ...(await service.findUnauthorizedApplicationIds({
      authContext,
      applicationIds: ALL_APPLICATION_IDS,
    })),
  ];
};

describe('ApplicationAccessService', () => {
  it('authorizes every application to a role with all applications', async () => {
    await expect(
      findUnauthorized(callerWith({ mainRoleAccesses: [ALL_APPLICATIONS] })),
    ).resolves.toEqual([]);
  });

  it('authorizes the applications a role lists, and the workspace and standard ones', async () => {
    await expect(
      findUnauthorized(callerWith({ mainRoleAccesses: [EXA_ONLY] })),
    ).resolves.toEqual([]);
  });

  it('withholds an application no role of the caller authorizes', async () => {
    await expect(
      findUnauthorized(callerWith({ mainRoleAccesses: [NO_APPLICATION] })),
    ).resolves.toEqual([EXA_APPLICATION_ID]);
  });

  it('withholds an application the limiting role of an agent does not authorize', async () => {
    await expect(
      findUnauthorized(
        callerWith({
          mainRoleAccesses: [ALL_APPLICATIONS],
          limitingRoleAccesses: [NO_APPLICATION],
        }),
      ),
    ).resolves.toEqual([EXA_APPLICATION_ID]);
  });

  it('narrows even the workspace application to what an AI run scope lists', async () => {
    await expect(
      findUnauthorized(
        callerWith({
          mainRoleAccesses: [ALL_APPLICATIONS],
          limitingRoleAccesses: [{ ...EXA_ONLY, source: 'runScope' }],
        }),
      ),
    ).resolves.toEqual([CUSTOM_APPLICATION_ID]);
  });

  it('limits a caller acting through an application by its role, except on that application', async () => {
    await expect(
      findUnauthorized(
        callerWith({
          mainRoleAccesses: [ALL_APPLICATIONS],
          actingApplication: {
            applicationId: EXA_APPLICATION_ID,
            roleAccess: NO_APPLICATION,
          },
        }),
      ),
    ).resolves.toEqual([]);

    await expect(
      findUnauthorized(
        callerWith({
          mainRoleAccesses: [ALL_APPLICATIONS],
          actingApplication: {
            applicationId: CUSTOM_APPLICATION_ID,
            roleAccess: NO_APPLICATION,
          },
        }),
      ),
    ).resolves.toEqual([EXA_APPLICATION_ID]);
  });

  it("does not check an application's own token against that application", async () => {
    await expect(
      findUnauthorized(
        callerWith({
          mainRoleAccesses: [NO_APPLICATION],
          ownApplicationId: EXA_APPLICATION_ID,
        }),
      ),
    ).resolves.toEqual([]);
  });

  it('withholds every application from a caller holding no role', async () => {
    await expect(
      findUnauthorized(callerWith({ mainRoleAccesses: [] })),
    ).resolves.toEqual(ALL_APPLICATION_IDS);
  });

  it('names the application it refuses', async () => {
    const service = await buildService(
      callerWith({ mainRoleAccesses: [NO_APPLICATION] }),
    );

    await expect(
      service.assertApplicationsAreAuthorizedOrThrow({
        authContext: userAuthContext,
        applicationIds: ALL_APPLICATION_IDS,
      }),
    ).rejects.toMatchObject({
      code: PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED,
      message: expect.stringContaining('Exa'),
    });
  });

  it('lists the active applications a member may not use', async () => {
    const service = await buildService(
      callerWith({ mainRoleAccesses: [NO_APPLICATION] }),
    );

    await expect(
      service.findUnauthorizedApplicationIdsForUserWorkspace({
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: 'user-workspace-id',
      }),
    ).resolves.toEqual([EXA_APPLICATION_ID]);
  });
});
