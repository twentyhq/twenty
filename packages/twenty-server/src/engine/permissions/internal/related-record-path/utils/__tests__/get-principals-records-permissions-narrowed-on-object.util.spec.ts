import {
  FieldMetadataType,
  type ObjectRecordsPermissions,
  RelationType,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatRelatedRecordPath } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path.type';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import {
  type BuildEntrySQLCondition,
  buildRelatedRecordPathJoinSQLCondition,
} from 'src/engine/permissions/internal/related-record-path/utils/build-related-record-path-join-sql-condition.util';
import { getPrincipalsRecordsPermissionsNarrowedOnObject } from 'src/engine/permissions/internal/related-record-path/utils/get-principals-records-permissions-narrowed-on-object.util';
import { omitPermissionsUnableToReadField } from 'src/engine/permissions/internal/related-record-path/utils/omit-permissions-unable-to-read-field.util';
import { withRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/with-rls-workspace-member-predicates.util';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000000';

const buildFlatEntityMaps = <TEntity extends { id: string }>(
  entities: TEntity[],
) =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      entities.map((entity) => [entity.id, entity]),
    ),
    universalIdentifierById: Object.fromEntries(
      entities.map((entity) => [entity.id, entity.id]),
    ),
    universalIdentifiersByApplicationId: {},
  }) as unknown as FlatEntityMaps<never>;

const buildObject = (nameSingular: string) =>
  ({
    id: nameSingular,
    universalIdentifier: nameSingular,
    nameSingular,
  }) as FlatObjectMetadata;

const buildRelationField = ({
  id,
  objectMetadataId,
  relationTargetObjectMetadataId,
  relationType,
  joinColumnName,
  relationTargetFieldMetadataId,
}: {
  id: string;
  objectMetadataId: string;
  relationTargetObjectMetadataId: string;
  relationType: RelationType;
  joinColumnName?: string;
  relationTargetFieldMetadataId?: string;
}) =>
  ({
    id,
    universalIdentifier: id,
    name: id,
    objectMetadataId,
    type: FieldMetadataType.RELATION,
    isActive: true,
    relationTargetObjectMetadataId,
    relationTargetFieldMetadataId,
    settings: { relationType, joinColumnName },
  }) as unknown as OrmFlatFieldMetadata;

const buildPath = ({
  objectMetadataId,
  firstFieldMetadataId,
  isInherent,
}: {
  objectMetadataId: string;
  firstFieldMetadataId: string;
  isInherent: boolean;
}) =>
  ({
    id: firstFieldMetadataId,
    universalIdentifier: firstFieldMetadataId,
    objectMetadataId,
    firstFieldMetadataId,
    secondFieldMetadataId: null,
    thirdFieldMetadataId: null,
    isInherent,
  }) as FlatRelatedRecordPath;

const company = buildObject('company');
const attachment = buildObject('attachment');
const opportunity = buildObject('opportunity');

const fields = [
  buildRelationField({
    id: 'companyAttachments',
    objectMetadataId: 'company',
    relationTargetObjectMetadataId: 'attachment',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetFieldMetadataId: 'attachmentCompany',
  }),
  buildRelationField({
    id: 'attachmentCompany',
    objectMetadataId: 'attachment',
    relationTargetObjectMetadataId: 'company',
    relationType: RelationType.MANY_TO_ONE,
    joinColumnName: 'companyId',
  }),
  buildRelationField({
    id: 'companyOpportunities',
    objectMetadataId: 'company',
    relationTargetObjectMetadataId: 'opportunity',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetFieldMetadataId: 'opportunityCompany',
  }),
  buildRelationField({
    id: 'opportunityCompany',
    objectMetadataId: 'opportunity',
    relationTargetObjectMetadataId: 'company',
    relationType: RelationType.MANY_TO_ONE,
    joinColumnName: 'companyId',
  }),
];

const companyAttachmentsPath = buildPath({
  objectMetadataId: 'company',
  firstFieldMetadataId: 'companyAttachments',
  isInherent: true,
});
const opportunityCompanyPath = buildPath({
  objectMetadataId: 'opportunity',
  firstFieldMetadataId: 'opportunityCompany',
  isInherent: false,
});

const buildRule = ({
  ruleId,
  unreadableFields = [],
}: {
  ruleId: string;
  unreadableFields?: string[];
}): RowLevelRecordsPermissions => ({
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

const buildObjectPermissions = (
  objectRecordsPermissions: Partial<ObjectRecordsPermissions>,
): ObjectRecordsPermissions => ({
  canCreateAllRecords: false,
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
  ...objectRecordsPermissions,
});

const buildRole = (
  objects: RoleRecordsPermissions['objects'],
): RoleRecordsPermissions => ({ ...NO_ROLE_RECORDS_PERMISSIONS, objects });

const buildMetadataMaps = (
  rolesPermissions: Record<string, RoleRecordsPermissions>,
): PermissionsMetadataMaps =>
  withRlsWorkspaceMemberPredicates({
    featureFlagsMap: {},
    rolesPermissions,
    flatObjectMetadataMaps: buildFlatEntityMaps([
      company,
      attachment,
      opportunity,
    ]),
    flatFieldMetadataMaps: buildFlatEntityMaps(fields),
    flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
    flatRelatedRecordPathMaps: buildFlatEntityMaps([
      companyAttachmentsPath,
      opportunityCompanyPath,
    ]),
  });

const buildPrincipals = (
  principals: Partial<PermissionsPrincipalsWithRolesContext> = {},
): PermissionsPrincipalsWithRolesContext => ({
  workspaceId: WORKSPACE_ID,
  mainPrincipal: { type: 'role', roleIds: ['sales', 'support'] },
  applicationPrincipal: { type: 'customApplication' },
  ...principals,
});

const buildEntrySQLCondition: BuildEntrySQLCondition = ({
  flatObjectMetadata,
  tableAlias,
  computedRecordPermissions,
}) => {
  const objectRecordsPermissions =
    computedRecordPermissions.objects[flatObjectMetadata.id];

  if (!isDefined(objectRecordsPermissions)) {
    return false;
  }

  if (objectRecordsPermissions.canReadAllRecords) {
    return true;
  }

  const ruleIds = (objectRecordsPermissions.rowLevelRecordsPermissions ?? [])
    .filter(({ canReadRecords }) => canReadRecords)
    .map(({ ruleId }) => ruleId);

  return (
    ruleIds.length > 0 && {
      sql: `"${tableAlias}"."ruleId" = ANY(:${tableAlias}RuleIds)`,
      parameters: { [`${tableAlias}RuleIds`]: ruleIds },
    }
  );
};

const buildAttachmentCondition = ({
  principals,
  metadataMaps,
  shouldRecomputeEveryObject,
}: {
  principals: PermissionsPrincipalsWithRolesContext;
  metadataMaps: PermissionsMetadataMaps;
  shouldRecomputeEveryObject: boolean;
}) => {
  const computedRecordPermissions = getPermissionsPrincipalsRecordsPermissions({
    principals,
    metadataMaps,
  });

  return buildRelatedRecordPathJoinSQLCondition({
    workspaceId: WORKSPACE_ID,
    flatObjectMetadata: attachment,
    tableAlias: 'attachment',
    metadataMaps,
    computedRecordPermissions,
    computeRecordPermissions: (narrowed) =>
      shouldRecomputeEveryObject
        ? getPermissionsPrincipalsRecordsPermissions({
            principals,
            metadataMaps: narrowed.narrowedMetadataMaps,
          })
        : getPrincipalsRecordsPermissionsNarrowedOnObject({
            principals,
            computedRecordPermissions,
            ...narrowed,
          }),
    buildEntrySQLCondition,
    canRelatedRecordPathExtendAccessToObject: () => true,
    arePrivateRecordsApplicable: () => false,
  });
};

const ownRecordsPermissions = buildObjectPermissions({
  rowLevelRecordsPermissions: [buildRule({ ruleId: 'ownRecords' })],
});

const NARROWING_CASES: {
  title: string;
  rolesPermissions: Record<string, RoleRecordsPermissions>;
  principals?: Partial<PermissionsPrincipalsWithRolesContext>;
  expectedParameters: Record<string, string[]> | undefined;
}[] = [
  {
    title: 'a role cannot read the relation field',
    rolesPermissions: {
      sales: buildRole({
        company: buildObjectPermissions({
          unreadableFields: ['companyAttachments'],
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'paris' })],
        }),
      }),
      support: buildRole({
        company: buildObjectPermissions({
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'london' })],
        }),
      }),
    },
    expectedParameters: { related_record_path_0RuleIds: ['london'] },
  },
  {
    title: 'a row-level rule makes the relation field unreadable',
    rolesPermissions: {
      sales: buildRole({
        company: buildObjectPermissions({
          rowLevelRecordsPermissions: [
            buildRule({
              ruleId: 'paris',
              unreadableFields: ['companyAttachments'],
            }),
            buildRule({ ruleId: 'berlin' }),
          ],
        }),
      }),
      support: buildRole({
        company: buildObjectPermissions({
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'london' })],
        }),
      }),
    },
    expectedParameters: { related_record_path_0RuleIds: ['berlin', 'london'] },
  },
  {
    title: 'the object is missing from a role',
    rolesPermissions: {
      sales: buildRole({
        company: buildObjectPermissions({
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'paris' })],
        }),
      }),
      support: buildRole({ person: ownRecordsPermissions }),
    },
    expectedParameters: { related_record_path_0RuleIds: ['paris'] },
  },
  {
    title: 'the object is missing from every role',
    rolesPermissions: {
      sales: buildRole({ person: ownRecordsPermissions }),
      support: buildRole({ person: ownRecordsPermissions }),
    },
    expectedParameters: undefined,
  },
  {
    title: 'a limiting role cannot read the relation field',
    rolesPermissions: {
      sales: buildRole({
        company: buildObjectPermissions({ canReadAllRecords: true }),
      }),
      support: buildRole({
        company: buildObjectPermissions({
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'london' })],
        }),
      }),
      agent: buildRole({
        company: buildObjectPermissions({
          canReadAllRecords: true,
          unreadableFields: ['companyAttachments'],
        }),
      }),
    },
    principals: {
      limitingPrincipal: { type: 'agent', agentId: 'agent', roleId: 'agent' },
    },
    expectedParameters: undefined,
  },
  {
    title: 'paths are chained',
    rolesPermissions: {
      sales: buildRole({
        company: buildObjectPermissions({
          rowLevelRecordsPermissions: [
            buildRule({
              ruleId: 'paris',
              unreadableFields: ['companyAttachments'],
            }),
            buildRule({ ruleId: 'berlin' }),
          ],
        }),
        opportunity: buildObjectPermissions({
          unreadableFields: ['opportunityCompany'],
          rowLevelRecordsPermissions: [buildRule({ ruleId: 'bigDeals' })],
        }),
      }),
      support: buildRole({ opportunity: ownRecordsPermissions }),
    },
    expectedParameters: {
      related_record_path_0RuleIds: ['berlin'],
      related_record_path_1RuleIds: ['ownRecords'],
    },
  },
];

describe('getPrincipalsRecordsPermissionsNarrowedOnObject', () => {
  it.each(NARROWING_CASES)(
    'should match the permissions recomputed on every object when $title',
    ({ rolesPermissions, principals: principalsOverride }) => {
      const principals = buildPrincipals(principalsOverride);
      const metadataMaps = buildMetadataMaps(rolesPermissions);

      for (const { objectMetadataId, fieldMetadataId } of [
        { objectMetadataId: 'company', fieldMetadataId: 'companyAttachments' },
        {
          objectMetadataId: 'opportunity',
          fieldMetadataId: 'opportunityCompany',
        },
      ]) {
        const narrowedMetadataMaps = omitPermissionsUnableToReadField({
          metadataMaps,
          objectMetadataId,
          fieldMetadataId,
        });

        expect(
          getPrincipalsRecordsPermissionsNarrowedOnObject({
            principals,
            computedRecordPermissions:
              getPermissionsPrincipalsRecordsPermissions({
                principals,
                metadataMaps,
              }),
            narrowedMetadataMaps,
            narrowedObjectMetadataId: objectMetadataId,
          }),
        ).toEqual(
          getPermissionsPrincipalsRecordsPermissions({
            principals,
            metadataMaps: narrowedMetadataMaps,
          }),
        );
      }
    },
  );

  it.each(NARROWING_CASES)(
    'should lead to the SQL condition built from permissions recomputed on every object when $title',
    ({
      rolesPermissions,
      principals: principalsOverride,
      expectedParameters,
    }) => {
      const principals = buildPrincipals(principalsOverride);
      const metadataMaps = buildMetadataMaps(rolesPermissions);
      const condition = buildAttachmentCondition({
        principals,
        metadataMaps,
        shouldRecomputeEveryObject: false,
      });

      expect(condition).toEqual(
        buildAttachmentCondition({
          principals,
          metadataMaps,
          shouldRecomputeEveryObject: true,
        }),
      );
      expect(
        typeof condition === 'boolean' ? undefined : condition.parameters,
      ).toEqual(expectedParameters);
    },
  );

  it('should compute the narrowed permissions once for the same principals', () => {
    const principals = buildPrincipals();
    const metadataMaps = buildMetadataMaps(NARROWING_CASES[0].rolesPermissions);
    const computedRecordPermissions =
      getPermissionsPrincipalsRecordsPermissions({ principals, metadataMaps });
    const computeNarrowedRecordsPermissions = () =>
      getPrincipalsRecordsPermissionsNarrowedOnObject({
        principals,
        computedRecordPermissions,
        narrowedMetadataMaps: omitPermissionsUnableToReadField({
          metadataMaps,
          objectMetadataId: 'company',
          fieldMetadataId: 'companyAttachments',
        }),
        narrowedObjectMetadataId: 'company',
      });

    expect(computeNarrowedRecordsPermissions()).toBe(
      computeNarrowedRecordsPermissions(),
    );
  });
});
