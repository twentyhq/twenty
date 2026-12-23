import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { WorkspaceRolesAccessCacheService } from 'src/engine/metadata-modules/role/services/workspace-roles-access-cache.service';

const compute = ({
  roleApplications = [],
}: {
  roleApplications?: {
    id: string;
    authorizedApplicationId: string;
    canAccessApplication: boolean;
    canAccessAllPermissionFlags: boolean;
  }[];
} = {}) =>
  new WorkspaceRolesAccessCacheService().computeForCache({
    workspaceId: 'workspace',
    rows: {
      role: [
        {
          id: 'role',
          canUpdateAllSettings: true,
          canAccessAllTools: false,
          canAccessAllApplications: true,
        },
        {
          id: 'empty-role',
          canUpdateAllSettings: false,
          canAccessAllTools: false,
          canAccessAllApplications: false,
        },
      ],
      rolePermissionFlag: {
        byRoleId: new Map([
          [
            'role',
            [
              { flag: PermissionFlagType.AI, permissionFlagId: 'ai' },
              { flag: PermissionFlagType.AI, permissionFlagId: 'ai' },
              { flag: PermissionFlagType.WORKFLOWS, permissionFlagId: 'app' },
            ],
          ],
        ]),
      },
      permissionFlag: [
        {
          id: 'ai',
          universalIdentifier: SystemPermissionFlag[PermissionFlagType.AI],
        },
        { id: 'app', universalIdentifier: 'app-flag' },
      ],
      roleApplication: {
        byRoleId: new Map([['role', roleApplications]]),
      },
      application: [{ id: 'exa-id', universalIdentifier: 'exa' }],
    },
  } as never);

describe('WorkspaceRolesAccessCacheService', () => {
  it('resolves each role to its switches, flags and application entries', () => {
    expect(
      compute({
        roleApplications: [
          {
            id: 'role-application',
            authorizedApplicationId: 'exa-id',
            canAccessApplication: false,
            canAccessAllPermissionFlags: false,
          },
        ],
      }),
    ).toEqual({
      role: {
        source: 'role',
        canUpdateAllSettings: true,
        canAccessAllTools: false,
        canAccessAllApplications: true,
        permissionFlagUniversalIdentifiers: [
          SystemPermissionFlag[PermissionFlagType.AI],
          'app-flag',
        ],
        applicationAccessByUniversalIdentifier: {
          exa: {
            canAccessApplication: false,
            canAccessAllPermissionFlags: false,
          },
        },
      },
      'empty-role': {
        source: 'role',
        canUpdateAllSettings: false,
        canAccessAllTools: false,
        canAccessAllApplications: false,
        permissionFlagUniversalIdentifiers: [],
        applicationAccessByUniversalIdentifier: {},
      },
    });
  });

  it('refuses an application entry pointing at an unknown application', () => {
    expect(() =>
      compute({
        roleApplications: [
          {
            id: 'role-application',
            authorizedApplicationId: 'missing-id',
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          },
        ],
      }),
    ).toThrow('Application with id missing-id not found');
  });

  it('stays plain data, since the workspace cache serialises it', () => {
    const rolesAccess = compute();

    expect(JSON.parse(JSON.stringify(rolesAccess))).toEqual(rolesAccess);
  });
});
