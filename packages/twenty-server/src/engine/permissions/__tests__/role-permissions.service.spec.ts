import { Test } from '@nestjs/testing';

import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const buildFlatEntityMaps = <TFlatEntity extends { id: string }>(
  flatEntities: TFlatEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    flatEntities.map((flatEntity) => [flatEntity.id, flatEntity]),
  ),
  universalIdentifierById: Object.fromEntries(
    flatEntities.map(({ id }) => [id, id]),
  ),
  universalIdentifiersByApplicationId: {},
});

const findRolesByUserWorkspaceIds = async (userWorkspaceIds: string[]) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      RolePermissionsService,
      { provide: PrincipalPermissionsReadService, useValue: {} },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: async () => ({
            flatRoleMaps: buildFlatEntityMaps([
              {
                id: 'member-role',
                label: 'Member',
                rolePermissionFlagIds: ['member-workflows'],
              },
              { id: 'system-role', rolePermissionFlagIds: [] },
            ]),
            flatRoleTargetMaps: buildFlatEntityMaps([
              {
                id: 'member-target',
                roleId: 'member-role',
                userWorkspaceId: 'user-workspace',
                isSystemSideEffect: false,
              },
              {
                id: 'system-target',
                roleId: 'system-role',
                userWorkspaceId: 'user-workspace',
                isSystemSideEffect: true,
              },
            ]),
            flatRolePermissionFlagMaps: buildFlatEntityMaps([
              {
                id: 'member-workflows',
                roleId: 'member-role',
                permissionFlagId: 'workflows',
                permissionFlagUniversalIdentifier: 'workflows',
              },
            ]),
            flatPermissionFlagMaps: buildFlatEntityMaps([
              {
                id: 'workflows',
                universalIdentifier: 'workflows',
                key: 'WORKFLOWS',
              },
            ]),
          }),
        },
      },
    ],
  }).compile();

  return testingModule.get(RolePermissionsService).findRolesByUserWorkspaceIds({
    workspaceId: 'workspace',
    userWorkspaceIds,
  });
};

describe('RolePermissionsService', () => {
  it('finds the assigned roles with their flags, without the ones the system assigned', async () => {
    const roles = (await findRolesByUserWorkspaceIds(['user-workspace'])).get(
      'user-workspace',
    );

    expect(roles).toHaveLength(1);
    expect(roles?.[0]).toMatchObject({
      id: 'member-role',
      label: 'Member',
      permissionFlags: [{ id: 'member-workflows', flag: 'WORKFLOWS' }],
    });
  });

  it('returns no role for a user workspace without one', async () => {
    expect(await findRolesByUserWorkspaceIds(['other-user-workspace'])).toEqual(
      new Map([['other-user-workspace', []]]),
    );
  });
});
