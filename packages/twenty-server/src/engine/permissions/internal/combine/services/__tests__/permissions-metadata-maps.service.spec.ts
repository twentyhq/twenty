import { Test } from '@nestjs/testing';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { resolveRlsWorkspaceMember } from 'src/engine/permissions/internal/rls/utils/resolve-rls-workspace-member.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

it('isolates member-bound rules between recipients and skips unrelated roles', async () => {
  const get = jest.fn(async (id: string) => ({
    id,
    deletedAt: id === 'former' ? new Date().toISOString() : null,
  }));
  const getOrRecompute = jest.fn().mockResolvedValue({
    flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
    flatFieldMetadataMapsOrm: createEmptyFlatEntityMaps(),
    flatRoleMaps: createEmptyFlatEntityMaps(),
    featureFlagsMap: {},
    rolesPermissions: {
      unrestricted: { objects: {} },
      team: {
        objects: {
          company: {
            rowLevelRecordsPermissions: [
              { predicates: [{ workspaceMemberFieldMetadataId: 'team' }] },
            ],
          },
        },
      },
    },
    flatWorkspaceMemberMaps: { records: { get } },
  });

  const module = await Test.createTestingModule({
    providers: [
      PermissionsMetadataMapsService,
      { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
    ],
  }).compile();
  const service = module.get(PermissionsMetadataMapsService);
  const read = async (workspaceMemberId: string, roleId = 'team') => {
    const principals: PermissionsPrincipalsWithRolesContext = {
      workspaceId: 'workspace',
      mainPrincipal: {
        type: 'workspaceMember',
        workspaceMemberId,
        roleIds: [roleId],
      },
      applicationPrincipal: { type: 'customApplication' },
    };
    return {
      principals,
      metadataMaps: await service.loadForPrincipals({ principals }),
    };
  };

  const [first, second, former, unrestricted] = await Promise.all([
    read('a'),
    read('b'),
    read('former'),
    read('c', 'unrestricted'),
  ]);

  expect(resolveRlsWorkspaceMember(first)?.id).toBe('a');
  expect(resolveRlsWorkspaceMember(second)?.id).toBe('b');
  expect(
    resolveRlsWorkspaceMember({ ...first, metadataMaps: second.metadataMaps }),
  ).toBeUndefined();
  expect(resolveRlsWorkspaceMember(former)).toBeUndefined();
  expect(resolveRlsWorkspaceMember(unrestricted)).toBeUndefined();
  expect(get).not.toHaveBeenCalledWith('c');
  await module.close();
});
