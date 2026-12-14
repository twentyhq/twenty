import { type ObjectRecordsPermissions } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/constants/no-role-records-permissions.constant';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const INVOICE_ID = 'invoice-id';

const FULL_ACCESS: ObjectRecordsPermissions = {
  canCreateAllRecords: true,
  canReadAllRecords: true,
  canUpdateAllRecords: true,
  canSoftDeleteAllRecords: true,
  canDestroyAllRecords: true,
  unreadableFields: [],
  uneditableFields: [],
};

const NO_ACCESS: ObjectRecordsPermissions = {
  ...FULL_ACCESS,
  canCreateAllRecords: false,
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
};

const buildRolesPermissions = (
  objectRecordsPermissionsByRoleId: Record<string, ObjectRecordsPermissions>,
): Record<string, RoleRecordsPermissions> =>
  Object.fromEntries(
    Object.entries(objectRecordsPermissionsByRoleId).map(
      ([roleId, objectRecordsPermissions]) => [
        roleId,
        {
          ...NO_ROLE_RECORDS_PERMISSIONS,
          objects: { [INVOICE_ID]: objectRecordsPermissions },
        },
      ],
    ),
  );

const buildFlatObjectMetadataMaps = (
  disabledObjectPermissionActions: FlatObjectMetadata['disabledObjectPermissionActions'],
): FlatEntityMaps<FlatObjectMetadata> => {
  const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> =
    createEmptyFlatEntityMaps();

  flatObjectMetadataMaps.byUniversalIdentifier.invoice =
    getFlatObjectMetadataMock({
      id: INVOICE_ID,
      universalIdentifier: 'invoice',
      disabledObjectPermissionActions,
    });
  flatObjectMetadataMaps.universalIdentifierById[INVOICE_ID] = 'invoice';

  return flatObjectMetadataMaps;
};

const buildMemberPrincipals = ({
  workspaceMemberId = 'member-id',
  roleIds,
}: {
  workspaceMemberId?: string;
  roleIds: string[];
}): PermissionsPrincipalsWithRolesContext => ({
  workspaceId: 'workspace-id',
  mainPrincipal: { type: 'workspaceMember', workspaceMemberId, roleIds },
  applicationPrincipal: { type: 'customApplication' },
});

const flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata> =
  createEmptyFlatEntityMaps();

describe('getPermissionsPrincipalsRecordsPermissions', () => {
  const metadataMaps = {
    rolesPermissions: buildRolesPermissions({
      'member-role-id': FULL_ACCESS,
      'guest-role-id': NO_ACCESS,
      'application-role-id': NO_ACCESS,
    }),
    flatObjectMetadataMaps: buildFlatObjectMetadataMaps([]),
    flatFieldMetadataMaps,
  };

  it('should reuse the result for equal principals resolved by another request', () => {
    const firstRecordsPermissions = getPermissionsPrincipalsRecordsPermissions({
      principals: buildMemberPrincipals({ roleIds: ['member-role-id'] }),
      metadataMaps,
    });

    expect(
      getPermissionsPrincipalsRecordsPermissions({
        principals: buildMemberPrincipals({ roleIds: ['member-role-id'] }),
        metadataMaps: { ...metadataMaps },
      }),
    ).toBe(firstRecordsPermissions);
  });

  it('should not share a result between principals holding other roles', () => {
    const memberRecordsPermissions = getPermissionsPrincipalsRecordsPermissions(
      {
        principals: buildMemberPrincipals({ roleIds: ['member-role-id'] }),
        metadataMaps,
      },
    );
    const guestRecordsPermissions = getPermissionsPrincipalsRecordsPermissions({
      principals: buildMemberPrincipals({
        workspaceMemberId: 'member-id',
        roleIds: ['guest-role-id'],
      }),
      metadataMaps,
    });

    expect(
      memberRecordsPermissions.objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(true);
    expect(guestRecordsPermissions.objects[INVOICE_ID]?.canReadAllRecords).toBe(
      false,
    );
  });

  it('should not share a result with the same role acting through an application', () => {
    const memberRecordsPermissions = getPermissionsPrincipalsRecordsPermissions(
      {
        principals: buildMemberPrincipals({ roleIds: ['member-role-id'] }),
        metadataMaps,
      },
    );
    const applicationRecordsPermissions =
      getPermissionsPrincipalsRecordsPermissions({
        principals: {
          ...buildMemberPrincipals({ roleIds: ['member-role-id'] }),
          applicationPrincipal: {
            type: 'application',
            applicationId: 'application-id',
            roleId: 'application-role-id',
          },
        },
        metadataMaps,
      });

    expect(
      memberRecordsPermissions.objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(true);
    expect(
      applicationRecordsPermissions.objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(false);
  });

  it('should narrow by a runtime limiting role without caching the narrowed result', () => {
    const principals = buildMemberPrincipals({ roleIds: ['member-role-id'] });
    const scopedRecordsPermissions = getPermissionsPrincipalsRecordsPermissions(
      {
        principals: {
          ...principals,
          runtimeLimitingRole: {
            recordsPermissions: buildRolesPermissions({ scope: NO_ACCESS })
              .scope,
            permissionFlags: {},
          },
        },
        metadataMaps,
      },
    );

    expect(
      scopedRecordsPermissions.objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(false);
    expect(
      getPermissionsPrincipalsRecordsPermissions({ principals, metadataMaps })
        .objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(true);
  });

  it('should recompute once the cache replaces the roles permissions', () => {
    const principals = buildMemberPrincipals({ roleIds: ['member-role-id'] });

    getPermissionsPrincipalsRecordsPermissions({ principals, metadataMaps });

    expect(
      getPermissionsPrincipalsRecordsPermissions({
        principals,
        metadataMaps: {
          ...metadataMaps,
          rolesPermissions: buildRolesPermissions({
            'member-role-id': NO_ACCESS,
          }),
        },
      }).objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(false);
  });

  it('should recompute once the cache replaces the object metadata', () => {
    const principals = buildMemberPrincipals({ roleIds: ['member-role-id'] });

    getPermissionsPrincipalsRecordsPermissions({ principals, metadataMaps });

    expect(
      getPermissionsPrincipalsRecordsPermissions({
        principals,
        metadataMaps: {
          ...metadataMaps,
          flatObjectMetadataMaps: buildFlatObjectMetadataMaps([
            'canReadObjectRecords',
          ]),
        },
      }).objects[INVOICE_ID]?.canReadAllRecords,
    ).toBe(false);
  });
});
