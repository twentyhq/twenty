/* @license Enterprise */

import {
  FeatureFlagKey,
  type ObjectRecordsPermissions,
  type ObjectRecordsOperationType,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { COMPANY_FLAT_OBJECT_MOCK } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/company-flat-object.mock';
import { type PermissionsRowAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { isRowAccessDeniedToPrincipals } from 'src/engine/permissions/internal/combine/utils/is-row-access-denied-to-principals.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { withComputedRecordPermissions } from 'src/engine/permissions/internal/combine/utils/__tests__/utils/with-computed-record-permissions.util';
import { withRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/with-rls-workspace-member-predicates.util';

const APPLICATION_ID = 'application-id';
const APPLICATION_ROLE_ID = 'application-role';
const READ_ONLY_ROLE_ID = 'read-only-role';

const flatObjectMetadata = {
  ...COMPANY_FLAT_OBJECT_MOCK,
  isSystem: false,
  applicationId: APPLICATION_ID,
};

const readOnlyPermissions: ObjectRecordsPermissions = {
  canCreateAllRecords: false,
  canReadAllRecords: true,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
};

const readOnlyPrincipals: PermissionsPrincipalsWithRolesContext = {
  workspaceId: 'workspace-id',
  mainPrincipal: { type: 'role', roleIds: [READ_ONLY_ROLE_ID] },
  applicationPrincipal: { type: 'customApplication' },
};

const owningApplicationPrincipals: PermissionsPrincipalsWithRolesContext = {
  workspaceId: 'workspace-id',
  mainPrincipal: {
    type: 'application',
    roleIds: [APPLICATION_ROLE_ID],
    applicationId: APPLICATION_ID,
  },
  applicationPrincipal: {
    type: 'application',
    roleId: APPLICATION_ROLE_ID,
    applicationId: APPLICATION_ID,
  },
};

const isDenied = ({
  principals = readOnlyPrincipals,
  operationType = 'read',
  featureFlagKeys = [],
  disabledObjectPermissionActions = [],
}: {
  principals?: PermissionsPrincipalsWithRolesContext;
  operationType?: ObjectRecordsOperationType;
  featureFlagKeys?: FeatureFlagKey[];
  disabledObjectPermissionActions?: typeof flatObjectMetadata.disabledObjectPermissionActions;
}) =>
  isRowAccessDeniedToPrincipals(
    withComputedRecordPermissions({
      principals,
      metadataMaps: withRlsWorkspaceMemberPredicates({
        flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
        flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
        flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
        rolesPermissions: {
          [READ_ONLY_ROLE_ID]: {
            ...NO_ROLE_RECORDS_PERMISSIONS,
            objects: { [flatObjectMetadata.id]: readOnlyPermissions },
          },
          [APPLICATION_ROLE_ID]: {
            ...NO_ROLE_RECORDS_PERMISSIONS,
            objects: { [flatObjectMetadata.id]: readOnlyPermissions },
          },
        },
        featureFlagsMap: Object.fromEntries(
          featureFlagKeys.map((featureFlagKey) => [featureFlagKey, true]),
        ),
      }),
      flatObjectMetadata: {
        ...flatObjectMetadata,
        disabledObjectPermissionActions,
      },
      operationType,
    }),
  );

describe('isRowAccessDeniedToPrincipals', () => {
  it('leaves a permitted operation to the grant paths', () => {
    expect(isDenied({})).toBe(false);
  });

  it('denies an operation the role lacks when no share can grant it', () => {
    expect(isDenied({ operationType: 'update' })).toBe(true);
    expect(
      isDenied({
        principals: {
          ...readOnlyPrincipals,
          mainPrincipal: { type: 'role', roleIds: ['missing-role'] },
          applicationPrincipal: { type: 'customApplication' },
        },
      }),
    ).toBe(true);
    expect(
      isDenied({
        operationType: 'create',
        featureFlagKeys: [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED],
      }),
    ).toBe(true);
  });

  it.each(['softDelete', 'destroy'] as const)(
    'leaves %s the role lacks to the share grant path',
    (operationType) => {
      expect(
        isDenied({
          operationType,
          featureFlagKeys: [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED],
        }),
      ).toBe(false);
    },
  );

  it('denies a disabled operation unless the principal owns the object', () => {
    expect(
      isDenied({
        disabledObjectPermissionActions: ['canReadObjectRecords'],
      }),
    ).toBe(true);
    expect(
      isDenied({
        principals: owningApplicationPrincipals,
        disabledObjectPermissionActions: ['canReadObjectRecords'],
      }),
    ).toBe(false);
  });

  it('leaves an operation shares can grant beyond the role to the grant paths', () => {
    expect(
      isDenied({
        operationType: 'update',
        featureFlagKeys: [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED],
      }),
    ).toBe(false);
  });

  describe('for a principal narrowed by a scope', () => {
    const scopedPrincipals = ({
      canReadObjectRecords,
    }: {
      canReadObjectRecords: boolean;
    }): PermissionsPrincipalsWithRolesContext => ({
      ...readOnlyPrincipals,
      runtimeLimitingRole: {
        recordsPermissions: {
          ...NO_ROLE_RECORDS_PERMISSIONS,
          objects: {
            [flatObjectMetadata.id]: {
              ...readOnlyPermissions,
              canReadAllRecords: canReadObjectRecords,
            },
          },
        },
        permissionFlagGrants: {
          canUpdateAllSettings: false,
          canAccessAllTools: false,
          permissionFlagUniversalIdentifiers: [],
        },
        applicationGrants: {
          canAccessAllApplications: false,
          applicationUniversalIdentifiers: [],
        },
      },
    });

    it('denies what the scope denies, though the role permits it', () => {
      expect(
        isDenied({
          principals: scopedPrincipals({ canReadObjectRecords: false }),
        }),
      ).toBe(true);
      expect(
        isDenied({
          principals: scopedPrincipals({ canReadObjectRecords: true }),
        }),
      ).toBe(false);
    });

    it('lets a share through when the scope reaches all records for the operation', () => {
      const principals: PermissionsPrincipalsWithRolesContext = {
        ...readOnlyPrincipals,
        runtimeLimitingRole: {
          recordsPermissions: {
            ...NO_ROLE_RECORDS_PERMISSIONS,
            objects: {
              [flatObjectMetadata.id]: {
                ...readOnlyPermissions,
                canUpdateAllRecords: true,
              },
            },
          },
          permissionFlagGrants: {
            canUpdateAllSettings: false,
            canAccessAllTools: false,
            permissionFlagUniversalIdentifiers: [],
          },
          applicationGrants: {
            canAccessAllApplications: false,
            applicationUniversalIdentifiers: [],
          },
        },
      };

      expect(
        isDenied({
          principals,
          operationType: 'update',
          featureFlagKeys: [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED],
        }),
      ).toBe(false);
    });

    it('never lets a share carry it past a scope that lacks the operation', () => {
      const principals = scopedPrincipals({ canReadObjectRecords: true });
      const featureFlagKeys = [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED];

      expect(
        isDenied({
          principals,
          operationType: 'update',
          featureFlagKeys,
        }),
      ).toBe(true);
    });
  });
});
