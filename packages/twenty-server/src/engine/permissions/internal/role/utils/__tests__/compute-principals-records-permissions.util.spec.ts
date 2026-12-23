import {
  FieldMetadataType,
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
} from 'twenty-shared/utils';

import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { validateOperationIsPermittedOrThrow } from 'src/engine/permissions/internal/role/utils/validate-operation-is-permitted-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import {
  type PermissionsPrincipalsRoleMaps,
  resolvePermissionsPrincipalsWithRoles,
} from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { computePrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type PrincipalsWithRoles = Pick<
  PermissionsPrincipalsWithRolesContext,
  'mainPrincipal' | 'limitingPrincipal' | 'applicationPrincipal'
>;

const OBJECT_ID = 'object-1';

const EMPTY_FLAT_OBJECT_METADATA_MAPS: FlatEntityMaps<FlatObjectMetadata> =
  createEmptyFlatEntityMaps();
const EMPTY_FLAT_FIELD_METADATA_MAPS: FlatEntityMaps<OrmFlatFieldMetadata> =
  createEmptyFlatEntityMaps();

const buildRoleMaps = (
  flatApplicationMaps: PermissionsPrincipalsRoleMaps['flatApplicationMaps'] = {
    byId: {},
  },
): PermissionsPrincipalsRoleMaps => ({
  roleIdsByTarget: createEmptyRoleIdsByTarget(),
  workspaceCustomApplicationId: 'workspace-custom-application-id',
  flatApplicationMaps,
});

const buildRoleRecordsPermissions = (
  objects: RoleRecordsPermissions['objects'],
): RoleRecordsPermissions => ({ ...NO_ROLE_RECORDS_PERMISSIONS, objects });

const agentRolePermissions = buildRoleRecordsPermissions({
  [OBJECT_ID]: {
    canCreateAllRecords: false,
    canReadAllRecords: true,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    unreadableFields: [],
    uneditableFields: [],
  },
});

const defaultRolePermissions = buildRoleRecordsPermissions({
  [OBJECT_ID]: {
    canCreateAllRecords: false,
    canReadAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    unreadableFields: [],
    uneditableFields: [],
  },
});

const rolesPermissions: Record<string, RoleRecordsPermissions> = {
  'agent-role-id': agentRolePermissions,
  'default-role-id': defaultRolePermissions,
};

const computeForPrincipals = (principals: PrincipalsWithRoles) =>
  computePrincipalsRecordsPermissions({
    principals,
    rolesPermissions,
    flatObjectMetadataMaps: EMPTY_FLAT_OBJECT_METADATA_MAPS,
    flatFieldMetadataMaps: EMPTY_FLAT_FIELD_METADATA_MAPS,
  });

const buildMemberAuthContext = ({
  workspaceMemberId,
  applicationId,
  agentId,
}: {
  workspaceMemberId: string;
  applicationId?: string;
  agentId?: string;
}): PermissionsAuthContext => ({
  type: 'user',
  workspace: { id: 'workspace-id' },
  workspaceMemberId,
  ...(isDefined(applicationId) ? { application: { id: applicationId } } : {}),
  ...(isDefined(agentId) ? { agentId } : {}),
});

const buildApiKeyAuthContext = ({
  apiKeyId,
  agentId,
  runtimeLimitingRole,
}: {
  apiKeyId: string;
  agentId?: string;
  runtimeLimitingRole?: RuntimeLimitingRole;
}): PermissionsAuthContext => ({
  type: 'apiKey',
  workspace: { id: 'workspace-id' },
  apiKey: { id: apiKeyId },
  ...(isDefined(agentId) ? { agentId } : {}),
  ...(isDefined(runtimeLimitingRole) ? { runtimeLimitingRole } : {}),
});

const computeForAuthContext = ({
  authContext,
  roleMaps,
}: {
  authContext: PermissionsAuthContext;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): RoleRecordsPermissions => {
  const principals = resolvePermissionsPrincipalsWithRoles({
    authContext,
    roleMaps,
  });

  return isDefined(principals)
    ? computePrincipalsRecordsPermissions({
        principals,
        rolesPermissions,
        flatObjectMetadataMaps: EMPTY_FLAT_OBJECT_METADATA_MAPS,
        flatFieldMetadataMaps: EMPTY_FLAT_FIELD_METADATA_MAPS,
      })
    : NO_ROLE_RECORDS_PERMISSIONS;
};

const PREDICATE: RowLevelPermissionPredicate = {
  id: 'predicate-id',
  roleId: 'role-id',
  objectMetadataId: OBJECT_ID,
  fieldMetadataId: 'field-id',
  operand: RowLevelPermissionPredicateOperand.IS,
  value: 'EMEA',
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberFieldMetadataId: null,
  workspaceMemberSubFieldName: null,
};

describe('computePrincipalsRecordsPermissions', () => {
  it('should resolve a single role unchanged', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: { type: 'role', roleIds: ['agent-role-id'] },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toEqual(agentRolePermissions);
  });

  it('should add up the grants of the main roles', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: {
          type: 'role',
          roleIds: ['default-role-id', 'agent-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toEqual(agentRolePermissions);
  });

  it('should resolve a role held by several principals as that role alone', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: {
          type: 'role',
          roleIds: ['default-role-id'],
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'default-application-id',
          roleId: 'default-role-id',
        },
      }),
    ).toEqual(defaultRolePermissions);
  });

  it('should intersect every role when several are provided', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: {
          type: 'role',
          roleIds: ['default-role-id'],
        },
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleId: 'agent-role-id',
        },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toEqual(defaultRolePermissions);
  });

  it('should keep an object a limiting role reaches through an RLS rule to the records of that rule', () => {
    const readAllRecords: ObjectRecordsPermissions = {
      canCreateAllRecords: false,
      canReadAllRecords: true,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
      unreadableFields: [],
      uneditableFields: [],
    };

    const recordsPermissions = computePrincipalsRecordsPermissions({
      principals: {
        mainPrincipal: { type: 'role', roleIds: ['main-role-id'] },
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleId: 'rls-agent-role-id',
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      rolesPermissions: {
        'main-role-id': buildRoleRecordsPermissions({
          [OBJECT_ID]: readAllRecords,
        }),
        'rls-agent-role-id': buildRoleRecordsPermissions({
          [OBJECT_ID]: {
            ...readAllRecords,
            canReadAllRecords: false,
            rowLevelRecordsPermissions: [
              {
                ruleId: 'rule-id',
                canCreateRecords: false,
                canReadRecords: true,
                canUpdateRecords: false,
                canSoftDeleteRecords: false,
                canDestroyRecords: false,
                predicates: [PREDICATE],
                predicateGroups: [],
                unreadableFields: ['rule-hidden-field-id'],
                uneditableFields: [],
              },
            ],
          },
        }),
      },
      flatObjectMetadataMaps: EMPTY_FLAT_OBJECT_METADATA_MAPS,
      flatFieldMetadataMaps: EMPTY_FLAT_FIELD_METADATA_MAPS,
    });

    expect(recordsPermissions.objects[OBJECT_ID]).toEqual({
      ...readAllRecords,
      canReadAllRecords: false,
      rowLevelRecordsPermissions: [
        expect.objectContaining({
          ruleId: 'rule-id',
          canReadRecords: true,
          predicates: [PREDICATE],
          unreadableFields: ['rule-hidden-field-id'],
        }),
      ],
    });
  });

  it('should keep the RLS rule of a role the limiting agent shares with the main principal', () => {
    const rowLevelOnly: ObjectRecordsPermissions = {
      canCreateAllRecords: false,
      canReadAllRecords: false,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
      unreadableFields: [],
      uneditableFields: [],
      rowLevelRecordsPermissions: [
        {
          ruleId: 'rule-id',
          canCreateRecords: false,
          canReadRecords: true,
          canUpdateRecords: false,
          canSoftDeleteRecords: false,
          canDestroyRecords: false,
          predicates: [PREDICATE],
          predicateGroups: [],
          unreadableFields: [],
          uneditableFields: [],
        },
      ],
    };

    const recordsPermissions = computePrincipalsRecordsPermissions({
      principals: {
        mainPrincipal: { type: 'role', roleIds: ['shared-role-id'] },
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleId: 'shared-role-id',
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      rolesPermissions: {
        'shared-role-id': buildRoleRecordsPermissions({
          [OBJECT_ID]: rowLevelOnly,
        }),
      },
      flatObjectMetadataMaps: EMPTY_FLAT_OBJECT_METADATA_MAPS,
      flatFieldMetadataMaps: EMPTY_FLAT_FIELD_METADATA_MAPS,
    });

    expect(
      recordsPermissions.objects[OBJECT_ID]?.rowLevelRecordsPermissions,
    ).toEqual([
      expect.objectContaining({
        canReadRecords: true,
        predicates: [PREDICATE, PREDICATE],
      }),
    ]);
  });

  it('should not grant a permission that only one of the roles allows', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: {
          type: 'role',
          roleIds: ['default-role-id'],
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'application-id',
          roleId: 'agent-role-id',
        },
      }).objects[OBJECT_ID]?.canReadAllRecords,
    ).toBe(false);
  });

  it('should deny when one of the intersected roles is missing from the cache', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: { type: 'role', roleIds: ['agent-role-id'] },
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleId: 'agent-role-id',
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'application-id',
          roleId: 'missing-role-id',
        },
      }),
    ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
  });

  it('should return empty permissions when the role is missing from the cache', () => {
    expect(
      computeForPrincipals({
        mainPrincipal: {
          type: 'apiKey',
          apiKeyId: 'api-key-id',
          roleIds: ['missing-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
  });

  it('should deny when the main principal has no role', () => {
    expect(
      computeForAuthContext({
        authContext: buildMemberAuthContext({
          workspaceMemberId: 'member-id',
          agentId: 'agent-id',
        }),
        roleMaps: {
          ...buildRoleMaps(),
          roleIdsByTarget: {
            ...createEmptyRoleIdsByTarget(),
            agentId: { 'agent-id': ['agent-role-id'] },
          },
        },
      }),
    ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
  });

  it('should deny when the limiting agent has lost its role', () => {
    const roleMaps = {
      ...buildRoleMaps(),
      roleIdsByTarget: {
        ...createEmptyRoleIdsByTarget(),
        apiKeyId: { 'api-key-id': ['default-role-id'] },
      },
    };
    expect(
      computeForAuthContext({
        authContext: buildApiKeyAuthContext({ apiKeyId: 'api-key-id' }),
        roleMaps,
      }),
    ).toEqual(defaultRolePermissions);
    expect(
      computeForAuthContext({
        authContext: buildApiKeyAuthContext({
          apiKeyId: 'api-key-id',
          agentId: 'deleted-agent-id',
        }),
        roleMaps,
      }),
    ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
  });

  it('should run an application agent within both its role and its application role', () => {
    const roleMaps = {
      ...buildRoleMaps({
        byId: {
          'application-id': {
            id: 'application-id',
            requestedRoleId: 'default-role-id',
            sourceType: ApplicationRegistrationSourceType.LOCAL,
            deletedAt: null,
          },
        },
      }),
      roleIdsByTarget: {
        ...createEmptyRoleIdsByTarget(),
        agentId: { 'agent-id': ['agent-role-id'] },
        targetApplicationId: { 'application-id': ['default-role-id'] },
      },
    };

    expect(
      computeForAuthContext({
        authContext: {
          type: 'application',
          workspace: { id: 'workspace-id' },
          application: { id: 'application-id' },
          agentId: 'agent-id',
        },
        roleMaps,
      }),
    ).toEqual(defaultRolePermissions);
  });

  it('should deny a webhook whose role cannot be found', () => {
    expect(
      computeForAuthContext({
        authContext: {
          type: 'webhook',
          workspace: { id: 'workspace-id' },
          webhook: { id: 'webhook-id' },
        },
        roleMaps: buildRoleMaps(),
      }),
    ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
  });

  describe('with member and application principals', () => {
    const computeForMemberThroughApplication = ({
      sourceType = ApplicationRegistrationSourceType.LOCAL,
      applicationRoleId = null,
      memberRoleId = 'default-role-id',
      hasGrantRole = true,
    }: {
      sourceType?: ApplicationRegistrationSourceType;
      applicationRoleId?: string | null;
      memberRoleId?: string | null;
      hasGrantRole?: boolean;
    }) =>
      computeForAuthContext({
        authContext: buildMemberAuthContext({
          workspaceMemberId: 'workspace-member-id',
          applicationId: 'application-id',
        }),
        roleMaps: {
          ...buildRoleMaps({
            byId: {
              'application-id': {
                id: 'application-id',
                requestedRoleId: applicationRoleId,
                sourceType,
                deletedAt: null,
              },
            },
          }),
          flatWorkspaceMemberMaps: {
            byId: { 'workspace-member-id': { userId: 'user-id' } },
            userWorkspaceIdByUserId: { 'user-id': 'user-workspace-id' },
          },
          roleIdsByTarget: {
            ...createEmptyRoleIdsByTarget(),
            userWorkspaceId: isDefined(memberRoleId)
              ? { 'user-workspace-id': [memberRoleId] }
              : {},
            targetApplicationId:
              hasGrantRole && isDefined(applicationRoleId)
                ? { 'application-id': [applicationRoleId] }
                : {},
          },
        },
      });

    it('should intersect the member role with the application role', () => {
      expect(
        computeForMemberThroughApplication({
          applicationRoleId: 'agent-role-id',
        }),
      ).toEqual(defaultRolePermissions);
    });

    it('should deny a member without a role', () => {
      expect(
        computeForMemberThroughApplication({
          applicationRoleId: 'agent-role-id',
          memberRoleId: null,
        }),
      ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
    });

    it('should deny an installed application without a role', () => {
      expect(computeForMemberThroughApplication({})).toEqual(
        NO_ROLE_RECORDS_PERMISSIONS,
      );
    });

    it('should deny an installed application whose grant is missing rather than use its requested role', () => {
      expect(
        computeForMemberThroughApplication({
          applicationRoleId: 'agent-role-id',
          hasGrantRole: false,
        }),
      ).toEqual(NO_ROLE_RECORDS_PERMISSIONS);
    });

    it('should fall back to the member role for an OAuth-only application', () => {
      expect(
        computeForMemberThroughApplication({
          sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        }),
      ).toEqual(defaultRolePermissions);
    });
  });
});

const INVOICE_ID = 'invoice-id';
const AMOUNT_FIELD_ID = 'amount-field-id';

const FULL_ACCESS: ObjectRecordsPermissions = {
  canCreateAllRecords: true,
  canReadAllRecords: true,
  canUpdateAllRecords: true,
  canSoftDeleteAllRecords: true,
  canDestroyAllRecords: true,
  unreadableFields: [],
  uneditableFields: [],
};

const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> =
  createEmptyFlatEntityMaps();

flatObjectMetadataMaps.byUniversalIdentifier.invoice =
  getFlatObjectMetadataMock({
    id: INVOICE_ID,
    universalIdentifier: 'invoice',
    nameSingular: 'invoice',
    fieldIds: [AMOUNT_FIELD_ID],
    applicationId: 'owning-application-id',
    disabledObjectPermissionActions: ['canDestroyObjectRecords'],
  });
flatObjectMetadataMaps.universalIdentifierById[INVOICE_ID] = 'invoice';

const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> =
  createEmptyFlatEntityMaps();

flatFieldMetadataMaps.byUniversalIdentifier.amount = getFlatFieldMetadataMock({
  id: AMOUNT_FIELD_ID,
  universalIdentifier: 'amount',
  name: 'amount',
  objectMetadataId: INVOICE_ID,
  type: FieldMetadataType.NUMBER,
  applicationId: 'owning-application-id',
  disabledFieldPermissionActions: ['canUpdateFieldValue'],
});
flatFieldMetadataMaps.universalIdentifierById[AMOUNT_FIELD_ID] = 'amount';

const flatApplicationMaps: PermissionsPrincipalsRoleMaps['flatApplicationMaps'] =
  {
    byId: {
      'owning-application-id': {
        id: 'owning-application-id',
        requestedRoleId: 'owning-application-role-id',
        sourceType: ApplicationRegistrationSourceType.LOCAL,
        deletedAt: null,
      },
      'other-application-id': {
        id: 'other-application-id',
        requestedRoleId: 'other-application-role-id',
        sourceType: ApplicationRegistrationSourceType.LOCAL,
        deletedAt: null,
      },
    },
  };

const disabledActionRolesPermissions = Object.fromEntries(
  [
    'user-role-id',
    'owning-application-role-id',
    'other-application-role-id',
  ].map((roleId) => [
    roleId,
    buildRoleRecordsPermissions({ [INVOICE_ID]: FULL_ACCESS }),
  ]),
);

describe('computePrincipalsRecordsPermissions disabled actions', () => {
  it.each<{
    actor: string;
    principals: PrincipalsWithRoles;
    canDestroy: boolean;
  }>([
    {
      actor: 'the owning application',
      principals: {
        mainPrincipal: {
          type: 'application',
          applicationId: 'owning-application-id',
          roleIds: ['owning-application-role-id'],
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'owning-application-id',
          roleId: 'owning-application-role-id',
        },
      },
      canDestroy: true,
    },
    {
      actor: 'another application',
      principals: {
        mainPrincipal: {
          type: 'application',
          applicationId: 'other-application-id',
          roleIds: ['other-application-role-id'],
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'other-application-id',
          roleId: 'other-application-role-id',
        },
      },
      canDestroy: false,
    },
    {
      actor: 'a user',
      principals: {
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: 'member-id',
          roleIds: ['user-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      canDestroy: false,
    },
    {
      actor: 'a user through the owning application',
      principals: {
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: 'member-id',
          roleIds: ['user-role-id'],
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'owning-application-id',
          roleId: 'owning-application-role-id',
        },
      },
      canDestroy: false,
    },
    {
      actor: "a user holding the owning application's default role",
      principals: {
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: 'member-id',
          roleIds: ['owning-application-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      canDestroy: false,
    },
    {
      actor: "an API key holding the owning application's default role",
      principals: {
        mainPrincipal: {
          type: 'apiKey',
          apiKeyId: 'api-key-id',
          roleIds: ['owning-application-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      canDestroy: false,
    },
    {
      actor: "an agent holding the owning application's default role",
      principals: {
        mainPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleIds: ['owning-application-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      canDestroy: false,
    },
    {
      actor: 'the owning application with a user holding its default role',
      principals: {
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: 'member-id',
          roleIds: ['owning-application-role-id'],
        },
        applicationPrincipal: {
          type: 'application',
          applicationId: 'owning-application-id',
          roleId: 'owning-application-role-id',
        },
      },
      canDestroy: false,
    },
  ])(
    'disabled actions allowed for $actor: $canDestroy',
    ({ principals, canDestroy }) => {
      const invoicePermissions = computePrincipalsRecordsPermissions({
        principals,
        rolesPermissions: disabledActionRolesPermissions,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }).objects[INVOICE_ID];

      expect(invoicePermissions?.canDestroyAllRecords).toBe(canDestroy);
      expect(
        invoicePermissions?.uneditableFields.includes(AMOUNT_FIELD_ID),
      ).toBe(!canDestroy);
      expect(
        invoicePermissions?.unreadableFields.includes(AMOUNT_FIELD_ID),
      ).toBe(false);
    },
  );

  describe('once the owning application runs with its grant', () => {
    const grantRolesPermissions = {
      ...disabledActionRolesPermissions,
      'owning-application-grant-role-id': buildRoleRecordsPermissions({
        [INVOICE_ID]: FULL_ACCESS,
      }),
    };

    const computeInvoicePermissions = (authContext: PermissionsAuthContext) => {
      const principals = resolvePermissionsPrincipalsWithRoles({
        authContext,
        roleMaps: {
          ...buildRoleMaps(flatApplicationMaps),
          flatWorkspaceMemberMaps: {
            byId: { 'member-id': { userId: 'user-id' } },
            userWorkspaceIdByUserId: { 'user-id': 'user-workspace-id' },
          },
          roleIdsByTarget: {
            ...createEmptyRoleIdsByTarget(),
            userWorkspaceId: {
              'user-workspace-id': ['owning-application-role-id'],
            },
            targetApplicationId: {
              'owning-application-id': ['owning-application-grant-role-id'],
            },
          },
        },
      });

      return isDefined(principals)
        ? computePrincipalsRecordsPermissions({
            principals,
            rolesPermissions: grantRolesPermissions,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          }).objects[INVOICE_ID]
        : undefined;
    };

    it('keeps its rights on its own objects through the grant', () => {
      expect(
        computeInvoicePermissions({
          type: 'application',
          workspace: { id: 'workspace-id' },
          application: { id: 'owning-application-id' },
        })?.canDestroyAllRecords,
      ).toBe(true);
    });

    it('still gives no owner rights to a member holding its requested role', () => {
      expect(
        computeInvoicePermissions(
          buildMemberAuthContext({
            workspaceMemberId: 'member-id',
            applicationId: 'owning-application-id',
          }),
        )?.canDestroyAllRecords,
      ).toBe(false);
    });
  });

  it('should keep the label identifier readable and restrict the inverse of a relation or morph relation', () => {
    const COMPANY_ID = 'company-id';
    const objectMaps: FlatEntityMaps<FlatObjectMetadata> =
      createEmptyFlatEntityMaps();

    objectMaps.byUniversalIdentifier.invoice = getFlatObjectMetadataMock({
      id: INVOICE_ID,
      universalIdentifier: 'invoice',
      applicationId: 'owning-application-id',
      labelIdentifierFieldMetadataId: 'invoice-name-field-id',
    });
    objectMaps.universalIdentifierById[INVOICE_ID] = 'invoice';
    objectMaps.byUniversalIdentifier.company = getFlatObjectMetadataMock({
      id: COMPANY_ID,
      universalIdentifier: 'company',
    });
    objectMaps.universalIdentifierById[COMPANY_ID] = 'company';

    const fieldMaps: FlatEntityMaps<FlatFieldMetadata> =
      createEmptyFlatEntityMaps();

    for (const flatFieldMetadata of [
      getFlatFieldMetadataMock({
        id: 'invoice-name-field-id',
        universalIdentifier: 'invoice-name',
        objectMetadataId: INVOICE_ID,
        type: FieldMetadataType.TEXT,
        applicationId: 'owning-application-id',
        disabledFieldPermissionActions: ['canReadFieldValue'],
      }),
      getFlatFieldMetadataMock({
        id: 'invoice-customer-field-id',
        universalIdentifier: 'invoice-customer',
        objectMetadataId: INVOICE_ID,
        type: FieldMetadataType.RELATION,
        applicationId: 'owning-application-id',
        relationTargetObjectMetadataId: COMPANY_ID,
        relationTargetFieldMetadataId: 'company-invoices-field-id',
        disabledFieldPermissionActions: ['canReadFieldValue'],
      }),
      getFlatFieldMetadataMock({
        id: 'invoice-payer-company-field-id',
        universalIdentifier: 'invoice-payer-company',
        objectMetadataId: INVOICE_ID,
        type: FieldMetadataType.MORPH_RELATION,
        morphId: 'invoice-payer',
        applicationId: 'owning-application-id',
        relationTargetObjectMetadataId: COMPANY_ID,
        relationTargetFieldMetadataId: 'company-paid-invoices-field-id',
        disabledFieldPermissionActions: ['canReadFieldValue'],
      }),
    ]) {
      fieldMaps.byUniversalIdentifier[flatFieldMetadata.universalIdentifier] =
        flatFieldMetadata;
      fieldMaps.universalIdentifierById[flatFieldMetadata.id] =
        flatFieldMetadata.universalIdentifier;
    }

    const { objects } = computePrincipalsRecordsPermissions({
      principals: {
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: 'member-id',
          roleIds: ['user-role-id'],
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      rolesPermissions: {
        'user-role-id': buildRoleRecordsPermissions({
          [INVOICE_ID]: FULL_ACCESS,
          [COMPANY_ID]: FULL_ACCESS,
        }),
      },
      flatObjectMetadataMaps: objectMaps,
      flatFieldMetadataMaps: fieldMaps,
    });

    expect(objects[INVOICE_ID]?.unreadableFields).not.toContain(
      'invoice-name-field-id',
    );
    expect(objects[COMPANY_ID]?.unreadableFields).toContain(
      'company-invoices-field-id',
    );
    expect(objects[COMPANY_ID]?.unreadableFields).toContain(
      'company-paid-invoices-field-id',
    );
  });
});

describe('computePrincipalsRecordsPermissions with a scope', () => {
  const USER_PREDICATE: RowLevelPermissionPredicate = {
    id: 'predicate-id',
    fieldMetadataId: AMOUNT_FIELD_ID,
    objectMetadataId: INVOICE_ID,
    operand: RowLevelPermissionPredicateOperand.IS,
    value: 'mine',
    subFieldName: null,
    rowLevelPermissionPredicateGroupId: null,
    workspaceMemberFieldMetadataId: null,
    workspaceMemberSubFieldName: null,
    roleId: 'user-role-id',
  };

  const rolesPermissionsWithPredicate = {
    ...disabledActionRolesPermissions,
    'user-role-id': buildRoleRecordsPermissions({
      [INVOICE_ID]: {
        canCreateAllRecords: false,
        canReadAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        unreadableFields: [],
        uneditableFields: [],
        rowLevelRecordsPermissions: [
          {
            ruleId: 'rule-id',
            canCreateRecords: true,
            canReadRecords: true,
            canUpdateRecords: true,
            canSoftDeleteRecords: true,
            canDestroyRecords: true,
            predicates: [USER_PREDICATE],
            predicateGroups: [],
            unreadableFields: [],
            uneditableFields: [],
          },
        ],
      },
    }),
  };

  const computeRecordsPermissions = ({
    apiKeyId = 'api-key-id',
    scopeObjectPermissions,
    hasScope = true,
  }: {
    apiKeyId?: string;
    scopeObjectPermissions?: ObjectRecordsPermissions;
    hasScope?: boolean;
  }) => {
    const principals = resolvePermissionsPrincipalsWithRoles({
      authContext: buildApiKeyAuthContext({
        apiKeyId,
        runtimeLimitingRole: hasScope
          ? {
              scope: {},
              recordsPermissions: buildRoleRecordsPermissions(
                isDefined(scopeObjectPermissions)
                  ? { [INVOICE_ID]: scopeObjectPermissions }
                  : {},
              ),
              permissionFlags: {},
            }
          : undefined,
      }),
      roleMaps: {
        ...buildRoleMaps(flatApplicationMaps),
        roleIdsByTarget: {
          ...createEmptyRoleIdsByTarget(),
          apiKeyId: { 'api-key-id': ['user-role-id'] },
        },
      },
    });

    return isDefined(principals)
      ? computePrincipalsRecordsPermissions({
          principals,
          rolesPermissions: rolesPermissionsWithPredicate,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        })
      : undefined;
  };

  const compute = (
    args: Parameters<typeof computeRecordsPermissions>[0],
  ): ObjectRecordsPermissions | undefined =>
    computeRecordsPermissions(args)?.objects[INVOICE_ID];

  it('narrows the roles to what the scope allows', () => {
    const invoicePermissions = compute({
      scopeObjectPermissions: {
        ...FULL_ACCESS,
        canUpdateAllRecords: false,
      },
    });

    expect(
      canAccessThroughAllRecordsOrRlsPermission({
        objectRecordsPermissions: invoicePermissions,
        operationType: 'read',
      }),
    ).toBe(true);
    expect(
      canAccessThroughAllRecordsOrRlsPermission({
        objectRecordsPermissions: invoicePermissions,
        operationType: 'update',
      }),
    ).toBe(false);
  });

  it('never grants what the roles deny', () => {
    const invoicePermissions = compute({
      scopeObjectPermissions: FULL_ACCESS,
    });

    expect(
      canAccessThroughAllRecordsOrRlsPermission({
        objectRecordsPermissions: invoicePermissions,
        operationType: 'destroy',
      }),
    ).toBe(false);
  });

  it('denies an object the scope leaves out', () => {
    const invoicePermissions = compute({});

    expect(
      canAccessThroughAllRecordsOrRlsPermission({
        objectRecordsPermissions: invoicePermissions,
        operationType: 'read',
      }),
    ).toBe(false);
    expect(
      canAccessThroughAllRecordsOrRlsPermission({
        objectRecordsPermissions: invoicePermissions,
        operationType: 'update',
      }),
    ).toBe(false);
  });

  it("keeps the roles' row-level predicates", () => {
    const invoicePermissions = compute({
      scopeObjectPermissions: FULL_ACCESS,
    });

    expect(
      invoicePermissions?.rowLevelRecordsPermissions?.map(
        ({ predicates }) => predicates,
      ),
    ).toEqual([[USER_PREDICATE]]);
  });

  it("keeps the roles' row-level predicates on a field the scope denies writing", () => {
    const invoicePermissions = compute({
      scopeObjectPermissions: {
        ...FULL_ACCESS,
        unreadableFields: [],
        uneditableFields: [AMOUNT_FIELD_ID],
      },
    });

    expect(
      invoicePermissions?.rowLevelRecordsPermissions?.map(
        ({ predicates }) => predicates,
      ),
    ).toEqual([[USER_PREDICATE]]);
  });

  it('adds the field restrictions of the scope', () => {
    const invoicePermissions = compute({
      scopeObjectPermissions: {
        ...FULL_ACCESS,
        unreadableFields: [AMOUNT_FIELD_ID],
        uneditableFields: [AMOUNT_FIELD_ID],
      },
    });

    expect(invoicePermissions?.unreadableFields).toContain(AMOUNT_FIELD_ID);
    expect(invoicePermissions?.uneditableFields).toContain(AMOUNT_FIELD_ID);
  });

  describe('inserting a record that sets the predicate field', () => {
    // the user role cannot update amount (a disabled action), which its own predicate exempts on insert
    const insertAmount = (
      recordsPermissions: RoleRecordsPermissions | undefined,
    ) =>
      validateOperationIsPermittedOrThrow({
        entityName: 'invoice',
        operationType: 'create',
        recordsPermissions:
          recordsPermissions ?? buildRoleRecordsPermissions({}),
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        objectIdByNameSingular: { invoice: INVOICE_ID },
        selectedColumns: [],
        updatedColumns: ['amount'],
      });

    it('is allowed without a scope', () => {
      expect(() =>
        insertAmount(computeRecordsPermissions({ hasScope: false })),
      ).not.toThrow();
    });

    it('is allowed when the scope does not restrict the field', () => {
      expect(() =>
        insertAmount(
          computeRecordsPermissions({
            scopeObjectPermissions: FULL_ACCESS,
          }),
        ),
      ).not.toThrow();
    });

    it('is allowed when the scope denies writing the field, as the predicate still bounds the value', () => {
      expect(() =>
        insertAmount(
          computeRecordsPermissions({
            scopeObjectPermissions: {
              ...FULL_ACCESS,
              unreadableFields: [],
              uneditableFields: [AMOUNT_FIELD_ID],
            },
          }),
        ),
      ).not.toThrow();
    });
  });

  it('grants nothing without a role', () => {
    expect(
      compute({
        apiKeyId: 'api-key-without-role',
        scopeObjectPermissions: FULL_ACCESS,
      }),
    ).toBeUndefined();
  });
});
