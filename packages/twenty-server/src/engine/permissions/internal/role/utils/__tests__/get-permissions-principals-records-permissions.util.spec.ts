import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/constants/no-role-records-permissions.constant';
import { computePrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

jest.mock(
  'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util',
  () => ({
    computePrincipalsRecordsPermissions: jest.fn(() => ({
      ...NO_ROLE_RECORDS_PERMISSIONS,
    })),
  }),
);

const buildPrincipals = (): PermissionsPrincipalsWithRolesContext => ({
  workspaceId: 'workspace-id',
  mainPrincipal: {
    type: 'workspaceMember',
    workspaceMemberId: 'workspace-member-id',
    roleIds: ['role-id'],
  },
  applicationPrincipal: { type: 'application', applicationId: 'app-id' },
});

const buildMetadataMaps = () => ({
  rolesPermissions: {},
  flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
  flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
  temporaryChannelWriteAccess: {
    objectMetadataIds: ['message-object-id'],
    adminRoleId: 'admin-role-id',
    adminWriteAccess: {
      canCreateAllRecords: true,
      canUpdateAllRecords: true,
      canSoftDeleteAllRecords: true,
      canDestroyAllRecords: false,
    },
    isRestoredForAdminMembers: true,
  },
});

describe('getPermissionsPrincipalsRecordsPermissions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should compute the records permissions once per principals and metadata snapshot', () => {
    const principals = buildPrincipals();
    const metadataMaps = buildMetadataMaps();

    const first = getPermissionsPrincipalsRecordsPermissions({
      principals,
      metadataMaps,
    });
    const second = getPermissionsPrincipalsRecordsPermissions({
      principals,
      metadataMaps,
    });

    expect(second).toBe(first);
    expect(computePrincipalsRecordsPermissions).toHaveBeenCalledTimes(1);
    expect(computePrincipalsRecordsPermissions).toHaveBeenCalledWith({
      principals,
      ...metadataMaps,
    });
  });

  it('should compute again for other principals or another metadata snapshot', () => {
    const principals = buildPrincipals();
    const metadataMaps = buildMetadataMaps();

    getPermissionsPrincipalsRecordsPermissions({ principals, metadataMaps });
    getPermissionsPrincipalsRecordsPermissions({
      principals: buildPrincipals(),
      metadataMaps,
    });
    getPermissionsPrincipalsRecordsPermissions({
      principals,
      metadataMaps: buildMetadataMaps(),
    });

    expect(computePrincipalsRecordsPermissions).toHaveBeenCalledTimes(3);
  });
});
