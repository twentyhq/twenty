import { Test } from '@nestjs/testing';

import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const EXA_APPLICATION_ID = 'exa-application-id';
const CUSTOM_APPLICATION_ID = 'custom-application-id';
const STANDARD_APPLICATION_ID = 'standard-application-id';

const userAuthContext = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as unknown as WorkspaceAuthContext;

const buildRole = (
  id: string,
  {
    canAccessAllApplications = false,
    roleApplicationIds = [],
  }: { canAccessAllApplications?: boolean; roleApplicationIds?: string[] },
) => ({ id, canAccessAllApplications, roleApplicationIds });

const ROLES = [
  buildRole('all-apps-role', { canAccessAllApplications: true }),
  buildRole('exa-role', { roleApplicationIds: ['exa-grant'] }),
  buildRole('all-apps-but-exa-role', {
    canAccessAllApplications: true,
    roleApplicationIds: ['exa-off'],
  }),
  buildRole('no-app-role', {}),
];

const buildRuntimeLimitingRole = (
  applicationUniversalIdentifiers: string[],
): RuntimeLimitingRole =>
  ({
    applicationGrants: {
      canAccessAllApplications: false,
      applicationPermissions: applicationUniversalIdentifiers.map(
        (applicationUniversalIdentifier) => ({
          applicationUniversalIdentifier,
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        }),
      ),
    },
  }) as unknown as RuntimeLimitingRole;

const buildService = async ({
  mainRoleIds,
  limitingRoleId,
  runtimeLimitingRole,
}: {
  mainRoleIds: string[];
  limitingRoleId?: string;
  runtimeLimitingRole?: RuntimeLimitingRole;
}) => {
  const resolvePermissionsPrincipals = jest.fn().mockResolvedValue({
    workspaceId: WORKSPACE_ID,
    mainPrincipal: { type: 'workspaceMember', roleIds: mainRoleIds },
    limitingPrincipal: limitingRoleId
      ? { type: 'agent', roleId: limitingRoleId }
      : undefined,
    applicationPrincipal: { type: 'customApplication' },
    runtimeLimitingRole,
  });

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
              idByUniversalIdentifier: {},
            },
            flatRoleMaps: {
              byUniversalIdentifier: Object.fromEntries(
                ROLES.map((role) => [role.id, role]),
              ),
              universalIdentifierById: Object.fromEntries(
                ROLES.map((role) => [role.id, role.id]),
              ),
            },
            userWorkspaceRoleMap: {
              'member-user-workspace': ['exa-role'],
              'no-app-user-workspace': ['no-app-role'],
            },
            flatRoleApplicationMaps: {
              byUniversalIdentifier: {
                'exa-grant': {
                  id: 'exa-grant',
                  authorizedApplicationId: EXA_APPLICATION_ID,
                  authorizedApplicationUniversalIdentifier: 'exa',
                  canAccessApplication: true,
                  canAccessAllPermissionFlags: false,
                },
                'exa-off': {
                  id: 'exa-off',
                  authorizedApplicationId: EXA_APPLICATION_ID,
                  authorizedApplicationUniversalIdentifier: 'exa',
                  canAccessApplication: false,
                  canAccessAllPermissionFlags: false,
                },
              },
              universalIdentifierById: {
                'exa-grant': 'exa-grant',
                'exa-off': 'exa-off',
              },
            },
          }),
        },
      },
      {
        provide: CoreEntityCacheService,
        useValue: {
          get: async () => ({
            workspaceCustomApplicationId: CUSTOM_APPLICATION_ID,
          }),
        },
      },
      {
        provide: PrincipalPermissionsReadService,
        useValue: { resolvePermissionsPrincipals },
      },
    ],
  }).compile();

  return testingModule.get(ApplicationAccessService);
};

const findUnauthorized = (
  service: ApplicationAccessService,
  authContext: WorkspaceAuthContext | undefined = userAuthContext,
) =>
  service
    .findUnauthorizedApplicationIds({
      workspaceId: WORKSPACE_ID,
      authContext,
      applicationIds: [
        EXA_APPLICATION_ID,
        CUSTOM_APPLICATION_ID,
        STANDARD_APPLICATION_ID,
      ],
    })
    .then((applicationIds) => [...applicationIds]);

describe('ApplicationAccessService', () => {
  it('authorizes every application to a role with all applications', async () => {
    const service = await buildService({ mainRoleIds: ['all-apps-role'] });

    await expect(findUnauthorized(service)).resolves.toEqual([]);
  });

  it('authorizes the applications a role lists, and the workspace and standard ones', async () => {
    const service = await buildService({ mainRoleIds: ['exa-role'] });

    await expect(findUnauthorized(service)).resolves.toEqual([]);
  });

  it('withholds an application no role of the caller authorizes', async () => {
    const service = await buildService({ mainRoleIds: ['no-app-role'] });

    await expect(findUnauthorized(service)).resolves.toEqual([
      EXA_APPLICATION_ID,
    ]);
  });

  it('withholds an application whose entry turns it off, despite all applications', async () => {
    const service = await buildService({
      mainRoleIds: ['all-apps-but-exa-role'],
    });

    await expect(findUnauthorized(service)).resolves.toEqual([
      EXA_APPLICATION_ID,
    ]);
  });

  it('withholds an application the limiting role of an agent does not authorize', async () => {
    const service = await buildService({
      mainRoleIds: ['all-apps-role'],
      limitingRoleId: 'no-app-role',
    });

    await expect(findUnauthorized(service)).resolves.toEqual([
      EXA_APPLICATION_ID,
    ]);
  });

  it('narrows even the workspace application to what an AI run scope lists', async () => {
    const service = await buildService({
      mainRoleIds: ['all-apps-role'],
      runtimeLimitingRole: buildRuntimeLimitingRole(['exa']),
    });

    await expect(findUnauthorized(service)).resolves.toEqual([
      CUSTOM_APPLICATION_ID,
    ]);
  });

  it("does not check an application's own token against that application", async () => {
    const service = await buildService({ mainRoleIds: ['no-app-role'] });

    await expect(
      service.isApplicationAuthorized({
        workspaceId: WORKSPACE_ID,
        authContext: {
          type: 'application',
          workspace: { id: WORKSPACE_ID },
          application: { id: EXA_APPLICATION_ID },
        } as unknown as WorkspaceAuthContext,
        applicationId: EXA_APPLICATION_ID,
      }),
    ).resolves.toBe(true);
  });

  it('gives a caller without an auth context only the workspace and standard applications', async () => {
    const service = await buildService({ mainRoleIds: [] });

    await expect(findUnauthorized(service, undefined)).resolves.toEqual([
      EXA_APPLICATION_ID,
    ]);
  });

  it('lists the installed applications no role of a member authorizes, leaving out the workspace and standard ones', async () => {
    const service = await buildService({ mainRoleIds: [] });

    await expect(
      service.findUnauthorizedApplicationIdsForUserWorkspace({
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: 'no-app-user-workspace',
      }),
    ).resolves.toEqual([EXA_APPLICATION_ID]);
    await expect(
      service.findUnauthorizedApplicationIdsForUserWorkspace({
        workspaceId: WORKSPACE_ID,
        userWorkspaceId: 'member-user-workspace',
      }),
    ).resolves.toEqual([]);
  });
});
