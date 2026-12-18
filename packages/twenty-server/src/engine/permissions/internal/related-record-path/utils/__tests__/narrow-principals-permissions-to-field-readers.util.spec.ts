import { type ObjectRecordsPermissions } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { narrowPrincipalsPermissionsToFieldReaders } from 'src/engine/permissions/internal/related-record-path/utils/narrow-principals-permissions-to-field-readers.util';
import { withRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/with-rls-workspace-member-predicates.util';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const buildRole = (
  objects: Record<string, Partial<ObjectRecordsPermissions>>,
): RoleRecordsPermissions => ({
  ...NO_ROLE_RECORDS_PERMISSIONS,
  objects: Object.fromEntries(
    Object.entries(objects).map(([objectMetadataId, permissions]) => [
      objectMetadataId,
      {
        canCreateAllRecords: false,
        canReadAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        unreadableFields: [],
        uneditableFields: [],
        ...permissions,
      },
    ]),
  ),
});

const buildRule = ({
  ruleId,
  unreadableFields = [],
}: {
  ruleId: string;
  unreadableFields?: string[];
}) => ({
  ruleId,
  canCreateRecords: false,
  canReadRecords: true,
  canUpdateRecords: false,
  canSoftDeleteRecords: false,
  canDestroyRecords: false,
  predicates: [],
  predicateGroups: [],
  unreadableFields,
  uneditableFields: [],
});

const buildMetadataMaps = (
  rolesPermissions: Record<string, RoleRecordsPermissions>,
): PermissionsMetadataMaps =>
  withRlsWorkspaceMemberPredicates({
    featureFlagsMap: {},
    rolesPermissions,
    flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
    flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
    flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
  });

const PRINCIPALS: PermissionsPrincipalsWithRolesContext = {
  workspaceId: '20202020-0000-4000-8000-000000000000',
  mainPrincipal: { type: 'role', roleIds: ['sales', 'support'] },
  limitingPrincipal: { type: 'agent', agentId: 'agent', roleId: 'agent' },
  applicationPrincipal: { type: 'customApplication' },
};

const allRecordsReader = buildRole({
  company: { canReadAllRecords: true },
  opportunity: { canReadAllRecords: true },
});

describe('narrowPrincipalsPermissionsToFieldReaders', () => {
  it.each([
    {
      title: 'a role cannot read the relation field',
      sales: buildRole({
        company: {
          unreadableFields: ['companyAttachments'],
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'paris' })],
        },
      }),
      support: buildRole({
        company: {
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'london' })],
        },
      }),
      agent: allRecordsReader,
    },
    {
      title: 'a row-level rule makes the relation field unreadable',
      sales: buildRole({
        company: {
          rowLevelRecordsPermissions: [
            buildRule({
              ruleId: 'paris',
              unreadableFields: ['companyAttachments'],
            }),
            buildRule({ ruleId: 'berlin' }),
          ],
        },
      }),
      support: buildRole({
        company: {
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'london' })],
        },
      }),
      agent: allRecordsReader,
    },
    {
      title: 'the object is missing from a role',
      sales: buildRole({
        company: {
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'paris' })],
        },
      }),
      support: buildRole({}),
      agent: allRecordsReader,
    },
    {
      title: 'a limiting role cannot read the relation field',
      sales: allRecordsReader,
      support: buildRole({}),
      agent: buildRole({
        company: {
          canReadAllRecords: true,
          unreadableFields: ['companyAttachments'],
        },
      }),
    },
  ])(
    'should match the permissions recomputed on every object when $title',
    ({ sales, support, agent }) => {
      const metadataMaps = buildMetadataMaps({ sales, support, agent });
      const narrowedPermissions = narrowPrincipalsPermissionsToFieldReaders({
        principals: PRINCIPALS,
        metadataMaps,
        computedRecordPermissions: getPermissionsPrincipalsRecordsPermissions({
          principals: PRINCIPALS,
          metadataMaps,
        }),
        objectMetadataId: 'company',
        fieldMetadataId: 'companyAttachments',
      });

      expect(narrowedPermissions.computedRecordPermissions).toEqual(
        getPermissionsPrincipalsRecordsPermissions({
          principals: PRINCIPALS,
          metadataMaps: narrowedPermissions.metadataMaps,
        }),
      );
    },
  );

  it('should only narrow the roles of the principals', () => {
    const outsider = buildRole({
      company: { unreadableFields: ['companyAttachments'] },
    });
    const metadataMaps = buildMetadataMaps({
      sales: allRecordsReader,
      support: allRecordsReader,
      agent: allRecordsReader,
      outsider,
    });

    expect(
      narrowPrincipalsPermissionsToFieldReaders({
        principals: PRINCIPALS,
        metadataMaps,
        computedRecordPermissions: getPermissionsPrincipalsRecordsPermissions({
          principals: PRINCIPALS,
          metadataMaps,
        }),
        objectMetadataId: 'company',
        fieldMetadataId: 'companyAttachments',
      }).metadataMaps.rolesPermissions.outsider,
    ).toBe(outsider);
  });
});
