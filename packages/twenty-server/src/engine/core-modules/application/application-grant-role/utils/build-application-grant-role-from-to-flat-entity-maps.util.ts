import {
  getApplicationGrantRoleUniversalIdentifier,
  getObjectPermissionUniversalIdentifier,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4, v5 } from 'uuid';

import { addLegacyRowLevelPermissionRuleGrantsToGrantRoleObjectPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/add-legacy-row-level-permission-rule-grants-to-grant-role-object-permissions.util';
import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';
import { computeApplicationGrantRoleLabel } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-label.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-universal-flat-entity-by-universal-identifiers-maps-or-throw.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type FlatAgentChatChannelRole } from 'src/engine/metadata-modules/flat-agent-chat-channel-role/types/flat-agent-chat-channel-role.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type UniversalFlatAgentChatChannelRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent-chat-channel-role.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

export const APPLICATION_GRANT_ROLE_METADATA_NAMES = [
  'role',
  'roleTarget',
  'objectPermission',
  'fieldPermission',
  'rolePermissionFlag',
  'rowLevelPermissionPredicateGroup',
  'rowLevelPermissionPredicate',
] as const;

type ApplicationGrantRoleMetadataName =
  (typeof APPLICATION_GRANT_ROLE_METADATA_NAMES)[number];

// The grant's own maps plus what their validators look up, such as all roles for label uniqueness
export const APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS = [
  ...new Set(
    APPLICATION_GRANT_ROLE_METADATA_NAMES.flatMap((metadataName) => [
      metadataName,
      ...getMetadataRelatedMetadataNamesForValidation(metadataName),
    ]),
  ),
].map(getMetadataFlatEntityMapsKey);

export type ApplicationGrantRoleFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  MetadataToFlatEntityMapsKey<
    Exclude<ApplicationGrantRoleMetadataName, 'roleTarget'>
  >
>;

type ApplicationGrantRoleUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  MetadataToFlatEntityMapsKey<ApplicationGrantRoleMetadataName>
>;

type GrantRoleAgentChatChannelRoleUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  'flatAgentChatChannelRoleMaps'
>;

type RolePermissionUniversalFlatEntityMaps = Omit<
  ApplicationGrantRoleUniversalFlatEntityMaps,
  'flatRoleMaps' | 'flatRoleTargetMaps'
>;

type BuildApplicationGrantRoleFromToFlatEntityMapsArgs = {
  targetFlatApplication: Pick<FlatApplication, 'name' | 'universalIdentifier'>;
  requestedFlatRole: FlatRole;
  existingGrantRole:
    | { flatRole: FlatRole; flatRoleTarget: FlatRoleTarget }
    | undefined;
  workspaceCustomApplicationUniversalIdentifier: string;
  flatEntityMaps: ApplicationGrantRoleFlatEntityMaps;
  // Optional for the 2.57 backfill command, which ran before app channels existed
  flatAgentChatChannelRoleMaps?: AllFlatEntityMaps['flatAgentChatChannelRoleMaps'];
  // Optional for the 2.57 backfill command, which ran before rules existed
  flatRowLevelPermissionRuleMaps?: AllFlatEntityMaps['flatRowLevelPermissionRuleMaps'];
  // What to write instead of a copy of the requested role, while an approval is pending
  approvedPermissions?: RolePermissionsManifest;
  now: string;
};

const toUniversalFlatEntityMaps = <
  TUniversalFlatEntity extends { universalIdentifier: string },
>(
  universalFlatEntities: TUniversalFlatEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    universalFlatEntities.map((universalFlatEntity) => [
      universalFlatEntity.universalIdentifier,
      universalFlatEntity,
    ]),
  ),
});

type RolePermissionMetadataName = Exclude<
  ApplicationGrantRoleMetadataName,
  'role' | 'roleTarget'
>;

type RolePermissionMappers = {
  [P in RolePermissionMetadataName]: (
    source: MetadataFlatEntity<P>,
  ) => MetadataUniversalFlatEntity<P> | undefined;
};

const mapUniversalFlatEntityMaps = <
  TSource,
  TTarget extends { universalIdentifier: string },
>(
  universalFlatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, TSource>>;
  },
  mapper: (source: TSource) => TTarget | undefined,
) =>
  toUniversalFlatEntityMaps(
    Object.values(universalFlatEntityMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map(mapper)
      .filter(isDefined),
  );

const findRolePermissionUniversalFlatEntityMaps = ({
  flatRole,
  flatEntityMaps,
  mappers,
}: {
  flatRole: FlatRole;
  flatEntityMaps: ApplicationGrantRoleFlatEntityMaps;
  mappers?: RolePermissionMappers;
}): RolePermissionUniversalFlatEntityMaps => ({
  flatObjectPermissionMaps: mapUniversalFlatEntityMaps(
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatObjectPermissionMaps,
      universalIdentifiers: flatRole.objectPermissionUniversalIdentifiers,
    }),
    mappers?.objectPermission ?? ((source) => source),
  ),
  flatFieldPermissionMaps: mapUniversalFlatEntityMaps(
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatFieldPermissionMaps,
      universalIdentifiers: flatRole.fieldPermissionUniversalIdentifiers,
    }),
    mappers?.fieldPermission ?? ((source) => source),
  ),
  flatRolePermissionFlagMaps: mapUniversalFlatEntityMaps(
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatRolePermissionFlagMaps,
      universalIdentifiers: flatRole.rolePermissionFlagUniversalIdentifiers,
    }),
    mappers?.rolePermissionFlag ?? ((source) => source),
  ),
  flatRowLevelPermissionPredicateGroupMaps: mapUniversalFlatEntityMaps(
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps:
        flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
      universalIdentifiers:
        flatRole.rowLevelPermissionPredicateGroupUniversalIdentifiers,
    }),
    mappers?.rowLevelPermissionPredicateGroup ?? ((source) => source),
  ),
  flatRowLevelPermissionPredicateMaps: mapUniversalFlatEntityMaps(
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps:
        flatEntityMaps.flatRowLevelPermissionPredicateMaps,
      universalIdentifiers:
        flatRole.rowLevelPermissionPredicateUniversalIdentifiers,
    }),
    mappers?.rowLevelPermissionPredicate ?? ((source) => source),
  ),
});

const findExistingGrantRoleUniversalFlatEntityMaps = ({
  existingGrantRole,
  flatEntityMaps,
}: BuildApplicationGrantRoleFromToFlatEntityMapsArgs): ApplicationGrantRoleUniversalFlatEntityMaps =>
  isDefined(existingGrantRole)
    ? {
        flatRoleMaps: toUniversalFlatEntityMaps([existingGrantRole.flatRole]),
        flatRoleTargetMaps: toUniversalFlatEntityMaps([
          existingGrantRole.flatRoleTarget,
        ]),
        ...findRolePermissionUniversalFlatEntityMaps({
          flatRole: existingGrantRole.flatRole,
          flatEntityMaps,
        }),
      }
    : {
        flatRoleMaps: toUniversalFlatEntityMaps([]),
        flatRoleTargetMaps: toUniversalFlatEntityMaps([]),
        flatObjectPermissionMaps: toUniversalFlatEntityMaps([]),
        flatFieldPermissionMaps: toUniversalFlatEntityMaps([]),
        flatRolePermissionFlagMaps: toUniversalFlatEntityMaps([]),
        flatRowLevelPermissionPredicateGroupMaps: toUniversalFlatEntityMaps([]),
        flatRowLevelPermissionPredicateMaps: toUniversalFlatEntityMaps([]),
      };

type GrantRoleOwner = {
  applicationUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  createdAt: string;
  updatedAt: string;
};

const findObjectPermissionUniversalIdentifierByObjectUniversalIdentifier = ({
  flatRole,
  flatObjectPermissionMaps,
}: {
  flatRole: FlatRole;
  flatObjectPermissionMaps: ApplicationGrantRoleFlatEntityMaps['flatObjectPermissionMaps'];
}): Map<string, string> =>
  new Map(
    flatRole.objectPermissionUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .map((flatObjectPermission) => [
        flatObjectPermission.objectMetadataUniversalIdentifier,
        flatObjectPermission.universalIdentifier,
      ]),
  );

// Reuses the identifier of the row it replaces, so a sync updates permissions in place
const buildApprovedGrantRolePermissionUniversalFlatEntityMaps = ({
  approvedPermissions,
  requestedFlatRole,
  existingGrantRole,
  flatEntityMaps,
  requestedRoleFlatRolePermissionFlagMaps,
  owner,
  toCopyUniversalIdentifier,
}: {
  approvedPermissions: RolePermissionsManifest;
  requestedFlatRole: FlatRole;
  existingGrantRole: BuildApplicationGrantRoleFromToFlatEntityMapsArgs['existingGrantRole'];
  flatEntityMaps: ApplicationGrantRoleFlatEntityMaps;
  requestedRoleFlatRolePermissionFlagMaps: RolePermissionUniversalFlatEntityMaps['flatRolePermissionFlagMaps'];
  owner: GrantRoleOwner;
  toCopyUniversalIdentifier: (sourceUniversalIdentifier: string) => string;
}): Pick<
  RolePermissionUniversalFlatEntityMaps,
  'flatObjectPermissionMaps' | 'flatRolePermissionFlagMaps'
> => {
  const requestedRoleObjectPermissionUniversalIdentifiers =
    findObjectPermissionUniversalIdentifierByObjectUniversalIdentifier({
      flatRole: requestedFlatRole,
      flatObjectPermissionMaps: flatEntityMaps.flatObjectPermissionMaps,
    });

  const grantRoleObjectPermissionUniversalIdentifiers = isDefined(
    existingGrantRole,
  )
    ? findObjectPermissionUniversalIdentifierByObjectUniversalIdentifier({
        flatRole: existingGrantRole.flatRole,
        flatObjectPermissionMaps: flatEntityMaps.flatObjectPermissionMaps,
      })
    : new Map<string, string>();

  const toObjectPermissionUniversalIdentifier = (
    objectUniversalIdentifier: string,
  ) => {
    const requestedRoleObjectPermissionUniversalIdentifier =
      requestedRoleObjectPermissionUniversalIdentifiers.get(
        objectUniversalIdentifier,
      );

    if (isDefined(requestedRoleObjectPermissionUniversalIdentifier)) {
      return toCopyUniversalIdentifier(
        requestedRoleObjectPermissionUniversalIdentifier,
      );
    }

    return (
      grantRoleObjectPermissionUniversalIdentifiers.get(
        objectUniversalIdentifier,
      ) ??
      toCopyUniversalIdentifier(
        getObjectPermissionUniversalIdentifier({
          applicationUniversalIdentifier:
            requestedFlatRole.applicationUniversalIdentifier,
          roleUniversalIdentifier: requestedFlatRole.universalIdentifier,
          objectUniversalIdentifier,
        }),
      )
    );
  };

  return {
    flatObjectPermissionMaps: toUniversalFlatEntityMaps(
      (approvedPermissions.recordsPermissions.objects ?? []).map((object) => ({
        ...owner,
        universalIdentifier: toObjectPermissionUniversalIdentifier(
          object.objectUniversalIdentifier,
        ),
        objectMetadataUniversalIdentifier: object.objectUniversalIdentifier,
        canReadObjectRecords: object.canReadAllRecords ?? null,
        canCreateObjectRecords: object.canCreateAllRecords ?? null,
        canUpdateObjectRecords: object.canUpdateAllRecords ?? null,
        canSoftDeleteObjectRecords: object.canSoftDeleteAllRecords ?? null,
        canDestroyObjectRecords: object.canDestroyAllRecords ?? null,
      })),
    ),
    flatRolePermissionFlagMaps: toUniversalFlatEntityMaps(
      Object.values(
        requestedRoleFlatRolePermissionFlagMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter((flatRolePermissionFlag) =>
          (
            approvedPermissions.permissionFlagUniversalIdentifiers ?? []
          ).includes(flatRolePermissionFlag.permissionFlagUniversalIdentifier),
        ),
    ),
  };
};

const buildDesiredGrantRoleUniversalFlatEntityMaps = ({
  targetFlatApplication,
  requestedFlatRole,
  existingGrantRole,
  workspaceCustomApplicationUniversalIdentifier,
  flatEntityMaps,
  flatAgentChatChannelRoleMaps,
  flatRowLevelPermissionRuleMaps,
  approvedPermissions,
  now,
}: BuildApplicationGrantRoleFromToFlatEntityMapsArgs): ApplicationGrantRoleUniversalFlatEntityMaps &
  Partial<GrantRoleAgentChatChannelRoleUniversalFlatEntityMaps> => {
  const grantRoleIdentity = isDefined(existingGrantRole)
    ? {
        universalIdentifier: existingGrantRole.flatRole.universalIdentifier,
        label: existingGrantRole.flatRole.label,
        createdAt: existingGrantRole.flatRole.createdAt,
      }
    : {
        universalIdentifier: getApplicationGrantRoleUniversalIdentifier({
          grantedApplicationUniversalIdentifier:
            targetFlatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        }),
        label: computeApplicationGrantRoleLabel({
          applicationName: targetFlatApplication.name,
          flatRoleMaps: flatEntityMaps.flatRoleMaps,
        }),
        createdAt: now,
      };

  const grantRoleTargetIdentity = isDefined(existingGrantRole)
    ? {
        universalIdentifier:
          existingGrantRole.flatRoleTarget.universalIdentifier,
        createdAt: existingGrantRole.flatRoleTarget.createdAt,
      }
    : { universalIdentifier: v4(), createdAt: now };

  const grantRoleUniversalIdentifier = grantRoleIdentity.universalIdentifier;

  // Copies are keyed on their source, so a sync updates the previous copy in place
  const toCopyUniversalIdentifier = (sourceUniversalIdentifier: string) =>
    v5(sourceUniversalIdentifier, grantRoleUniversalIdentifier);

  const owner = {
    applicationUniversalIdentifier:
      workspaceCustomApplicationUniversalIdentifier,
    roleUniversalIdentifier: grantRoleUniversalIdentifier,
    createdAt: now,
    updatedAt: now,
  };

  const rolePermissionUniversalFlatEntityMaps =
    findRolePermissionUniversalFlatEntityMaps({
      flatRole: requestedFlatRole,
      flatEntityMaps,
      mappers: {
        objectPermission: (source) => ({
          ...owner,
          universalIdentifier: toCopyUniversalIdentifier(
            source.universalIdentifier,
          ),
          objectMetadataUniversalIdentifier:
            source.objectMetadataUniversalIdentifier,
          canReadObjectRecords: source.canReadObjectRecords ?? null,
          canCreateObjectRecords: source.canCreateObjectRecords ?? null,
          canUpdateObjectRecords: source.canUpdateObjectRecords ?? null,
          canSoftDeleteObjectRecords: source.canSoftDeleteObjectRecords ?? null,
          canDestroyObjectRecords: source.canDestroyObjectRecords ?? null,
        }),
        fieldPermission: (source) =>
          isDefined(source.rowLevelPermissionPredicateGroupUniversalIdentifier)
            ? undefined
            : {
                ...owner,
                universalIdentifier: toCopyUniversalIdentifier(
                  source.universalIdentifier,
                ),
                objectMetadataUniversalIdentifier:
                  source.objectMetadataUniversalIdentifier,
                fieldMetadataUniversalIdentifier:
                  source.fieldMetadataUniversalIdentifier,
                rowLevelPermissionPredicateGroupUniversalIdentifier: null,
                rowLevelPermissionRuleUniversalIdentifier: null,
                sourceFieldMetadataUniversalIdentifier:
                  source.sourceFieldMetadataUniversalIdentifier,
                canReadFieldValue: source.canReadFieldValue ?? null,
                canUpdateFieldValue: source.canUpdateFieldValue ?? null,
              },
        rolePermissionFlag: (source) => ({
          ...owner,
          universalIdentifier: toCopyUniversalIdentifier(
            source.universalIdentifier,
          ),
          permissionFlagUniversalIdentifier:
            source.permissionFlagUniversalIdentifier,
        }),
        // An application role is a limiting role, which carries no RLS
        rowLevelPermissionPredicateGroup: () => undefined,
        rowLevelPermissionPredicate: () => undefined,
      },
    });

  return {
    flatRoleMaps: toUniversalFlatEntityMaps([
      {
        ...grantRoleIdentity,
        applicationUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        description: requestedFlatRole.description,
        icon: requestedFlatRole.icon,
        canUpdateAllSettings: requestedFlatRole.canUpdateAllSettings,
        canAccessAllTools: requestedFlatRole.canAccessAllTools,
        canAccessAllAgentChatChannels:
          requestedFlatRole.canAccessAllAgentChatChannels,
        canReadAllObjectRecords: requestedFlatRole.canReadAllObjectRecords,
        canCreateAllObjectRecords: requestedFlatRole.canCreateAllObjectRecords,
        canUpdateAllObjectRecords: requestedFlatRole.canUpdateAllObjectRecords,
        canSoftDeleteAllObjectRecords:
          requestedFlatRole.canSoftDeleteAllObjectRecords,
        canDestroyAllObjectRecords:
          requestedFlatRole.canDestroyAllObjectRecords,
        ...(isDefined(approvedPermissions)
          ? {
              canUpdateAllSettings:
                approvedPermissions.canUpdateAllSettings ?? false,
              canAccessAllTools: approvedPermissions.canAccessAllTools ?? false,
              canAccessAllAgentChatChannels:
                approvedPermissions.canAccessAllAgentChatChannels ?? false,
              canReadAllObjectRecords:
                approvedPermissions.recordsPermissions.canReadAllRecords ??
                false,
              canCreateAllObjectRecords:
                approvedPermissions.recordsPermissions.canCreateAllRecords ??
                false,
              canUpdateAllObjectRecords:
                approvedPermissions.recordsPermissions.canUpdateAllRecords ??
                false,
              canSoftDeleteAllObjectRecords:
                approvedPermissions.recordsPermissions
                  .canSoftDeleteAllRecords ?? false,
              canDestroyAllObjectRecords:
                approvedPermissions.recordsPermissions.canDestroyAllRecords ??
                false,
            }
          : {}),
        isEditable: false,
        isSystemSideEffect: false,
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: false,
        canBeAssignedToApplications: true,
        roleTargetUniversalIdentifiers: [],
        objectPermissionUniversalIdentifiers: [],
        fieldPermissionUniversalIdentifiers: [],
        rowLevelPermissionRuleUniversalIdentifiers: [],
        rolePermissionFlagUniversalIdentifiers: [],
        rowLevelPermissionPredicateUniversalIdentifiers: [],
        rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
        agentChatChannelRoleUniversalIdentifiers: [],
        updatedAt: now,
      },
    ]),
    flatRoleTargetMaps: toUniversalFlatEntityMaps([
      {
        ...owner,
        ...grantRoleTargetIdentity,
        isSystemSideEffect: false,
        userWorkspaceId: null,
        agentUniversalIdentifier: null,
        apiKeyId: null,
        webhookUniversalIdentifier: null,
        targetApplicationUniversalIdentifier:
          targetFlatApplication.universalIdentifier,
      },
    ]),
    ...rolePermissionUniversalFlatEntityMaps,
    ...(isDefined(approvedPermissions)
      ? buildApprovedGrantRolePermissionUniversalFlatEntityMaps({
          approvedPermissions,
          requestedFlatRole,
          existingGrantRole,
          flatEntityMaps,
          requestedRoleFlatRolePermissionFlagMaps:
            rolePermissionUniversalFlatEntityMaps.flatRolePermissionFlagMaps,
          owner,
          toCopyUniversalIdentifier,
        })
      : {
          flatObjectPermissionMaps: toUniversalFlatEntityMaps(
            addLegacyRowLevelPermissionRuleGrantsToGrantRoleObjectPermissions({
              grantRoleFlatObjectPermissions: Object.values(
                rolePermissionUniversalFlatEntityMaps.flatObjectPermissionMaps
                  .byUniversalIdentifier,
              ).filter(isDefined),
              requestedRoleFlatRowLevelPermissionRules:
                requestedFlatRole.rowLevelPermissionRuleUniversalIdentifiers
                  .map(
                    (ruleUniversalIdentifier) =>
                      flatRowLevelPermissionRuleMaps?.byUniversalIdentifier[
                        ruleUniversalIdentifier
                      ],
                  )
                  .filter(isDefined),
              buildGrantRoleFlatObjectPermission: ({
                objectMetadataUniversalIdentifier,
                grants,
              }) => ({
                ...owner,
                universalIdentifier: toCopyUniversalIdentifier(
                  getObjectPermissionUniversalIdentifier({
                    applicationUniversalIdentifier:
                      requestedFlatRole.applicationUniversalIdentifier,
                    roleUniversalIdentifier:
                      requestedFlatRole.universalIdentifier,
                    objectUniversalIdentifier:
                      objectMetadataUniversalIdentifier,
                  }),
                ),
                objectMetadataUniversalIdentifier,
                ...grants,
              }),
            }),
          ),
        }),
  };
};

// From is the current grant, to is the grant matching the requested role: the builder diffs them
export const buildApplicationGrantRoleFromToFlatEntityMaps = (
  args: BuildApplicationGrantRoleFromToFlatEntityMapsArgs,
): FromToAllUniversalFlatEntityMaps => {
  const from = findExistingGrantRoleUniversalFlatEntityMaps(args);
  const to = buildDesiredGrantRoleUniversalFlatEntityMaps(args);

  return {
    flatRoleMaps: { from: from.flatRoleMaps, to: to.flatRoleMaps },
    flatRoleTargetMaps: {
      from: from.flatRoleTargetMaps,
      to: to.flatRoleTargetMaps,
    },
    flatObjectPermissionMaps: {
      from: from.flatObjectPermissionMaps,
      to: to.flatObjectPermissionMaps,
    },
    flatFieldPermissionMaps: {
      from: from.flatFieldPermissionMaps,
      to: to.flatFieldPermissionMaps,
    },
    flatRolePermissionFlagMaps: {
      from: from.flatRolePermissionFlagMaps,
      to: to.flatRolePermissionFlagMaps,
    },
    flatRowLevelPermissionPredicateGroupMaps: {
      from: from.flatRowLevelPermissionPredicateGroupMaps,
      to: to.flatRowLevelPermissionPredicateGroupMaps,
    },
    flatRowLevelPermissionPredicateMaps: {
      from: from.flatRowLevelPermissionPredicateMaps,
      to: to.flatRowLevelPermissionPredicateMaps,
    },
    ...(isDefined(args.flatAgentChatChannelRoleMaps) &&
    isDefined(to.flatAgentChatChannelRoleMaps)
      ? {
          flatAgentChatChannelRoleMaps: {
            from: findAgentChatChannelRoleUniversalFlatEntityMaps({
              flatRole: args.existingGrantRole?.flatRole,
              flatAgentChatChannelRoleMaps: args.flatAgentChatChannelRoleMaps,
            }),
            to: to.flatAgentChatChannelRoleMaps,
          },
        }
      : {}),
  };
};
