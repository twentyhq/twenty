import {
  getFieldPermissionUniversalIdentifier,
  type RoleManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v5 } from 'uuid';

import { fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-records-permissions.util';
import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { buildFromToFlatEntityMapsOfMetadataNames } from 'src/engine/metadata-modules/role/utils/build-from-to-flat-entity-maps-of-metadata-names.util';
import { toUniversalFlatEntityMaps } from 'src/engine/metadata-modules/role/utils/to-universal-flat-entity-maps.util';
import {
  PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX,
  PRINCIPAL_BASE_ACCESS_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
} from 'src/engine/permissions/internal/principal-base-access-role/constants/principal-base-access-role.constant';
import {
  type UnreadableNestedFieldDeclaration,
  type PrincipalBaseAccessRole,
} from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getBaseAccessRolePrincipalName } from 'src/engine/permissions/internal/principal-base-access-role/utils/get-base-access-role-principal-name.util';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { type UniversalFlatFieldPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-permission.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

const BASE_ACCESS_ROLE_DESCRIPTIONS: Record<
  PrincipalBaseAccessRole['principal']['type'],
  string
> = {
  userWorkspace: 'Permissions of one workspace member',
  application: 'Permissions of one application',
  apiKeys: 'Permissions of API keys',
};

export const PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES = [
  'role',
  'roleTarget',
  'objectPermission',
  'fieldPermission',
  'rowLevelPermissionRule',
  'rowLevelPermissionPredicateGroup',
  'rowLevelPermissionPredicate',
] as const;

type PrincipalBaseAccessRoleFlatEntityMapsKey = MetadataToFlatEntityMapsKey<
  (typeof PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES)[number]
>;

type PrincipalBaseAccessRoleUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  PrincipalBaseAccessRoleFlatEntityMapsKey
>;

const withUnreadableNestedFields = ({
  fieldPermissions,
  unreadableNestedFields = [],
  applicationUniversalIdentifier,
  roleUniversalIdentifier,
  now,
}: {
  fieldPermissions: UniversalFlatFieldPermission[];
  unreadableNestedFields?: UnreadableNestedFieldDeclaration[];
  applicationUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  now: string;
}): UniversalFlatFieldPermission[] => {
  const nestedFieldPermissions = unreadableNestedFields.map(
    ({
      objectUniversalIdentifier,
      fieldUniversalIdentifier,
      sourceFieldUniversalIdentifier,
    }): UniversalFlatFieldPermission => ({
      universalIdentifier: getFieldPermissionUniversalIdentifier({
        applicationUniversalIdentifier,
        roleUniversalIdentifier,
        fieldUniversalIdentifier,
        rowLevelPermissionPredicateGroupUniversalIdentifier: null,
      }),
      applicationUniversalIdentifier,
      roleUniversalIdentifier,
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      fieldMetadataUniversalIdentifier: fieldUniversalIdentifier,
      rowLevelPermissionPredicateGroupUniversalIdentifier: null,
      rowLevelPermissionRuleUniversalIdentifier: null,
      sourceFieldMetadataUniversalIdentifier: sourceFieldUniversalIdentifier,
      canReadFieldValue: null,
      canUpdateFieldValue: null,
      createdAt: now,
      updatedAt: now,
    }),
  );
  const findNestedFieldPermission = ({
    universalIdentifier,
  }: UniversalFlatFieldPermission) =>
    nestedFieldPermissions.find(
      (nestedFieldPermission) =>
        nestedFieldPermission.universalIdentifier === universalIdentifier,
    );

  return [
    ...fieldPermissions.map((fieldPermission) => ({
      ...fieldPermission,
      sourceFieldMetadataUniversalIdentifier:
        findNestedFieldPermission(fieldPermission)
          ?.sourceFieldMetadataUniversalIdentifier ?? null,
    })),
    ...nestedFieldPermissions.filter(
      (nestedFieldPermission) =>
        !fieldPermissions.some(
          ({ universalIdentifier }) =>
            universalIdentifier === nestedFieldPermission.universalIdentifier,
        ),
    ),
  ];
};

const findEntitiesOfRoles = <
  TFlatEntity extends { roleUniversalIdentifier: string },
>({
  flatEntityMaps,
  roleUniversalIdentifiers,
}: {
  flatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
  };
  roleUniversalIdentifiers: Set<string>;
}): TFlatEntity[] =>
  Object.values(flatEntityMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(({ roleUniversalIdentifier }) =>
      roleUniversalIdentifiers.has(roleUniversalIdentifier),
    );

const findCreatedAt = ({
  existingUniversalFlatEntities,
  universalIdentifier,
  now,
}: {
  existingUniversalFlatEntities: {
    universalIdentifier: string;
    createdAt: string;
  }[];
  universalIdentifier: string;
  now: string;
}): string =>
  existingUniversalFlatEntities.find(
    (existingUniversalFlatEntity) =>
      existingUniversalFlatEntity.universalIdentifier === universalIdentifier,
  )?.createdAt ?? now;

export const buildPrincipalBaseAccessRolesFromToFlatEntityMaps = ({
  objectUniversalIdentifiers,
  principalBaseAccessRoles,
  flatEntityMaps,
  workspaceCustomApplicationUniversalIdentifier,
  now,
}: {
  objectUniversalIdentifiers: string[];
  principalBaseAccessRoles: PrincipalBaseAccessRole[];
  flatEntityMaps: Pick<
    AllFlatEntityMaps,
    PrincipalBaseAccessRoleFlatEntityMapsKey
  >;
  workspaceCustomApplicationUniversalIdentifier: string;
  now: string;
}): FromToAllUniversalFlatEntityMaps => {
  const existingFlatRoles = Object.values(
    flatEntityMaps.flatRoleMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(isPrincipalBaseAccessRole);
  const existingRoleUniversalIdentifiers = new Set(
    existingFlatRoles.map(({ universalIdentifier }) => universalIdentifier),
  );
  const keptRoleUniversalIdentifiers = new Set(
    principalBaseAccessRoles.map(({ principal }) =>
      getPrincipalBaseAccessRoleUniversalIdentifier({ principal }),
    ),
  );
  const findExistingEntities = <
    TFlatEntity extends {
      roleUniversalIdentifier: string;
      objectMetadataUniversalIdentifier: string;
    },
  >(existingFlatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
  }) =>
    findEntitiesOfRoles({
      flatEntityMaps: existingFlatEntityMaps,
      roleUniversalIdentifiers: existingRoleUniversalIdentifiers,
    }).filter(
      ({ roleUniversalIdentifier, objectMetadataUniversalIdentifier }) =>
        !keptRoleUniversalIdentifiers.has(roleUniversalIdentifier) ||
        objectUniversalIdentifiers.includes(objectMetadataUniversalIdentifier),
    );
  const existingFlatRoleTargets = findEntitiesOfRoles({
    flatEntityMaps: flatEntityMaps.flatRoleTargetMaps,
    roleUniversalIdentifiers: existingRoleUniversalIdentifiers,
  });

  const from: PrincipalBaseAccessRoleUniversalFlatEntityMaps = {
    flatRoleMaps: toUniversalFlatEntityMaps(existingFlatRoles),
    flatRoleTargetMaps: toUniversalFlatEntityMaps(existingFlatRoleTargets),
    flatObjectPermissionMaps: toUniversalFlatEntityMaps(
      findExistingEntities(flatEntityMaps.flatObjectPermissionMaps),
    ),
    flatFieldPermissionMaps: toUniversalFlatEntityMaps(
      findExistingEntities(flatEntityMaps.flatFieldPermissionMaps),
    ),
    flatRowLevelPermissionRuleMaps: toUniversalFlatEntityMaps(
      findExistingEntities(flatEntityMaps.flatRowLevelPermissionRuleMaps),
    ),
    flatRowLevelPermissionPredicateGroupMaps: toUniversalFlatEntityMaps(
      findExistingEntities(
        flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
      ),
    ),
    flatRowLevelPermissionPredicateMaps: toUniversalFlatEntityMaps(
      findExistingEntities(flatEntityMaps.flatRowLevelPermissionPredicateMaps),
    ),
  };

  const desiredEntities = principalBaseAccessRoles.map(
    ({ principal, recordsPermissions, unreadableNestedFields }) => {
      const roleUniversalIdentifier =
        getPrincipalBaseAccessRoleUniversalIdentifier({ principal });
      const roleManifest: RoleManifest = {
        universalIdentifier: roleUniversalIdentifier,
        label: `${PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX}${getBaseAccessRolePrincipalName(principal)}`,
        description: BASE_ACCESS_ROLE_DESCRIPTIONS[principal.type],
        icon: 'IconLock',
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: false,
        recordsPermissions,
      };
      const converterArgs = {
        roleManifest,
        applicationUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        now,
      };
      const recordsPermissionsEntities =
        fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow(converterArgs);
      const buildRoleTarget = (userWorkspaceId: string) => {
        const roleTargetUniversalIdentifier =
          existingFlatRoleTargets.find(
            (flatRoleTarget) =>
              flatRoleTarget.roleUniversalIdentifier ===
                roleUniversalIdentifier &&
              flatRoleTarget.userWorkspaceId === userWorkspaceId,
          )?.universalIdentifier ??
          v5(
            `${roleUniversalIdentifier}:roleTarget`,
            PRINCIPAL_BASE_ACCESS_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
          );

        return {
          universalIdentifier: roleTargetUniversalIdentifier,
          applicationUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          roleUniversalIdentifier,
          isSystemSideEffect: true,
          userWorkspaceId,
          agentUniversalIdentifier: null,
          apiKeyId: null,
          webhookUniversalIdentifier: null,
          workflowUniversalIdentifier: null,
          targetApplicationUniversalIdentifier: null,
          createdAt: findCreatedAt({
            existingUniversalFlatEntities: existingFlatRoleTargets,
            universalIdentifier: roleTargetUniversalIdentifier,
            now,
          }),
          updatedAt: now,
        };
      };

      return {
        role: {
          ...fromRoleManifestToUniversalFlatRole(converterArgs),
          isEditable: false,
          isSystemSideEffect: true,
          createdAt: findCreatedAt({
            existingUniversalFlatEntities: existingFlatRoles,
            universalIdentifier: roleUniversalIdentifier,
            now,
          }),
        },
        // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
        roleTarget:
          principal.type === 'userWorkspace'
            ? buildRoleTarget(principal.userWorkspaceId)
            : undefined,
        ...recordsPermissionsEntities,
        fieldPermissions: withUnreadableNestedFields({
          fieldPermissions: recordsPermissionsEntities.fieldPermissions,
          unreadableNestedFields,
          applicationUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          roleUniversalIdentifier,
          now,
        }),
      };
    },
  );

  const to: PrincipalBaseAccessRoleUniversalFlatEntityMaps = {
    flatRoleMaps: toUniversalFlatEntityMaps(
      desiredEntities.map(({ role }) => role),
    ),
    flatRoleTargetMaps: toUniversalFlatEntityMaps(
      desiredEntities.map(({ roleTarget }) => roleTarget).filter(isDefined),
    ),
    flatObjectPermissionMaps: toUniversalFlatEntityMaps(
      desiredEntities.flatMap(({ objectPermissions }) => objectPermissions),
    ),
    flatFieldPermissionMaps: toUniversalFlatEntityMaps(
      desiredEntities.flatMap(({ fieldPermissions }) => fieldPermissions),
    ),
    flatRowLevelPermissionRuleMaps: toUniversalFlatEntityMaps(
      desiredEntities.flatMap(({ rules }) => rules),
    ),
    flatRowLevelPermissionPredicateGroupMaps: toUniversalFlatEntityMaps(
      desiredEntities.flatMap(({ predicateGroups }) => predicateGroups),
    ),
    flatRowLevelPermissionPredicateMaps: toUniversalFlatEntityMaps(
      desiredEntities.flatMap(({ predicates }) => predicates),
    ),
  };

  return buildFromToFlatEntityMapsOfMetadataNames({
    metadataNames: PRINCIPAL_BASE_ACCESS_ROLE_METADATA_NAMES,
    from,
    to,
  });
};
