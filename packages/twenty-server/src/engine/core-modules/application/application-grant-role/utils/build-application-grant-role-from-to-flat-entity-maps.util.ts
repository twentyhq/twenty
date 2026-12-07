import {
  getApplicationGrantRoleUniversalIdentifier,
  getObjectPermissionUniversalIdentifier,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4, v5 } from 'uuid';

import { type ApplicationGrantRoleFlatEntityMaps } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-flat-entity-maps.type';
import { type ApplicationGrantRoleMetadataName } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-metadata-name.type';
import { RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';
import { ROLE_COLUMN_BY_RECORDS_PERMISSION } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-records-permission.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { fromRecordsPermissionsToObjectPermissionColumns } from 'src/engine/core-modules/application/application-grant-role/utils/from-records-permissions-to-object-permission-columns.util';
import { computeApplicationGrantRoleLabel } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-label.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-universal-flat-entity-by-universal-identifiers-maps-or-throw.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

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
  grantPermissions: GrantRolePermissions;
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

const findRolePermissionUniversalFlatEntityMaps = ({
  flatRole,
  flatEntityMaps,
}: {
  flatRole: FlatRole;
  flatEntityMaps: ApplicationGrantRoleFlatEntityMaps;
}): RolePermissionUniversalFlatEntityMaps => ({
  flatObjectPermissionMaps:
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatObjectPermissionMaps,
      universalIdentifiers: flatRole.objectPermissionUniversalIdentifiers,
    }),
  flatFieldPermissionMaps:
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatFieldPermissionMaps,
      universalIdentifiers: flatRole.fieldPermissionUniversalIdentifiers,
    }),
  flatRolePermissionFlagMaps:
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatRolePermissionFlagMaps,
      universalIdentifiers: flatRole.rolePermissionFlagUniversalIdentifiers,
    }),
  flatRowLevelPermissionPredicateGroupMaps:
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps:
        flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
      universalIdentifiers:
        flatRole.rowLevelPermissionPredicateGroupUniversalIdentifiers,
    }),
  flatRowLevelPermissionPredicateMaps:
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps:
        flatEntityMaps.flatRowLevelPermissionPredicateMaps,
      universalIdentifiers:
        flatRole.rowLevelPermissionPredicateUniversalIdentifiers,
    }),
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

const findRolePermissionFlagUniversalIdentifierByPermissionFlagUniversalIdentifier =
  ({
    flatRole,
    flatRolePermissionFlagMaps,
  }: {
    flatRole: FlatRole;
    flatRolePermissionFlagMaps: ApplicationGrantRoleFlatEntityMaps['flatRolePermissionFlagMaps'];
  }): Map<string, string> =>
    new Map(
      flatRole.rolePermissionFlagUniversalIdentifiers
        .map(
          (universalIdentifier) =>
            flatRolePermissionFlagMaps.byUniversalIdentifier[
              universalIdentifier
            ],
        )
        .filter(isDefined)
        .map((flatRolePermissionFlag) => [
          flatRolePermissionFlag.permissionFlagUniversalIdentifier,
          flatRolePermissionFlag.universalIdentifier,
        ]),
    );

const buildGrantRolePermissionUniversalFlatEntityMaps = ({
  grantPermissions,
  requestedFlatRole,
  existingGrantRole,
  flatEntityMaps,
  owner,
  toCopyUniversalIdentifier,
}: {
  grantPermissions: GrantRolePermissions;
  requestedFlatRole: FlatRole;
  existingGrantRole: BuildApplicationGrantRoleFromToFlatEntityMapsArgs['existingGrantRole'];
  flatEntityMaps: ApplicationGrantRoleFlatEntityMaps;
  owner: GrantRoleOwner;
  toCopyUniversalIdentifier: (sourceUniversalIdentifier: string) => string;
}): RolePermissionUniversalFlatEntityMaps => {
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
    const grantRoleObjectPermissionUniversalIdentifier =
      grantRoleObjectPermissionUniversalIdentifiers.get(
        objectUniversalIdentifier,
      );

    if (isDefined(grantRoleObjectPermissionUniversalIdentifier)) {
      return grantRoleObjectPermissionUniversalIdentifier;
    }

    return toCopyUniversalIdentifier(
      requestedRoleObjectPermissionUniversalIdentifiers.get(
        objectUniversalIdentifier,
      ) ??
        getObjectPermissionUniversalIdentifier({
          applicationUniversalIdentifier:
            requestedFlatRole.applicationUniversalIdentifier,
          roleUniversalIdentifier: requestedFlatRole.universalIdentifier,
          objectUniversalIdentifier,
        }),
    );
  };

  const requestedRolePermissionFlagUniversalIdentifiers =
    findRolePermissionFlagUniversalIdentifierByPermissionFlagUniversalIdentifier(
      {
        flatRole: requestedFlatRole,
        flatRolePermissionFlagMaps: flatEntityMaps.flatRolePermissionFlagMaps,
      },
    );

  const grantRolePermissionFlagUniversalIdentifiers = isDefined(
    existingGrantRole,
  )
    ? findRolePermissionFlagUniversalIdentifierByPermissionFlagUniversalIdentifier(
        {
          flatRole: existingGrantRole.flatRole,
          flatRolePermissionFlagMaps: flatEntityMaps.flatRolePermissionFlagMaps,
        },
      )
    : new Map<string, string>();

  const toRolePermissionFlagUniversalIdentifier = (
    permissionFlagUniversalIdentifier: string,
  ) =>
    grantRolePermissionFlagUniversalIdentifiers.get(
      permissionFlagUniversalIdentifier,
    ) ??
    toCopyUniversalIdentifier(
      requestedRolePermissionFlagUniversalIdentifiers.get(
        permissionFlagUniversalIdentifier,
      ) ?? permissionFlagUniversalIdentifier,
    );

  return {
    flatObjectPermissionMaps: toUniversalFlatEntityMaps(
      grantPermissions.recordsPermissions.objects.map(
        ({ objectUniversalIdentifier, ...recordsPermissions }) => ({
          ...owner,
          universalIdentifier: toObjectPermissionUniversalIdentifier(
            objectUniversalIdentifier,
          ),
          objectMetadataUniversalIdentifier: objectUniversalIdentifier,
          ...fromRecordsPermissionsToObjectPermissionColumns(
            recordsPermissions,
          ),
        }),
      ),
    ),
    flatRolePermissionFlagMaps: toUniversalFlatEntityMaps(
      grantPermissions.permissionFlagUniversalIdentifiers.map(
        (permissionFlagUniversalIdentifier) => ({
          ...owner,
          universalIdentifier: toRolePermissionFlagUniversalIdentifier(
            permissionFlagUniversalIdentifier,
          ),
          permissionFlagUniversalIdentifier,
        }),
      ),
    ),
    flatFieldPermissionMaps: toUniversalFlatEntityMaps([]),
    flatRowLevelPermissionPredicateGroupMaps: toUniversalFlatEntityMaps([]),
    flatRowLevelPermissionPredicateMaps: toUniversalFlatEntityMaps([]),
  };
};

const fromGrantRolePermissionsToRoleColumns = ({
  recordsPermissions,
  canUpdateAllSettings,
  canAccessAllTools,
  canAccessAllAgentChatChannels,
}: GrantRolePermissions) => ({
  ...(Object.fromEntries(
    RECORDS_PERMISSIONS.map((recordsPermission) => [
      ROLE_COLUMN_BY_RECORDS_PERMISSION[recordsPermission],
      recordsPermissions[recordsPermission],
    ]),
  ) as Record<
    (typeof ROLE_COLUMN_BY_RECORDS_PERMISSION)[keyof typeof ROLE_COLUMN_BY_RECORDS_PERMISSION],
    boolean
  >),
  canUpdateAllSettings,
  canAccessAllTools,
  canAccessAllAgentChatChannels,
});

const findAgentChatChannelRoleUniversalFlatEntityMaps = ({
  flatRole,
  flatAgentChatChannelRoleMaps,
}: {
  flatRole:
    | Pick<FlatRole, 'agentChatChannelRoleUniversalIdentifiers'>
    | undefined;
  flatAgentChatChannelRoleMaps: AllFlatEntityMaps['flatAgentChatChannelRoleMaps'];
}) =>
  isDefined(flatRole)
    ? getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatAgentChatChannelRoleMaps,
        universalIdentifiers: flatRole.agentChatChannelRoleUniversalIdentifiers,
      })
    : toUniversalFlatEntityMaps([]);

const buildDesiredGrantRoleUniversalFlatEntityMaps = ({
  targetFlatApplication,
  requestedFlatRole,
  existingGrantRole,
  workspaceCustomApplicationUniversalIdentifier,
  flatEntityMaps,
  flatAgentChatChannelRoleMaps,
  grantPermissions,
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

  return {
    flatRoleMaps: toUniversalFlatEntityMaps([
      {
        ...grantRoleIdentity,
        applicationUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        description: requestedFlatRole.description,
        icon: requestedFlatRole.icon,
        ...fromGrantRolePermissionsToRoleColumns(grantPermissions),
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
    ...buildGrantRolePermissionUniversalFlatEntityMaps({
      grantPermissions,
      requestedFlatRole,
      existingGrantRole,
      flatEntityMaps,
      owner,
      toCopyUniversalIdentifier,
    }),
    ...(isDefined(flatAgentChatChannelRoleMaps)
      ? {
          flatAgentChatChannelRoleMaps: toUniversalFlatEntityMaps(
            Object.values(
              findAgentChatChannelRoleUniversalFlatEntityMaps({
                flatRole: requestedFlatRole,
                flatAgentChatChannelRoleMaps,
              }).byUniversalIdentifier,
            )
              .filter(isDefined)
              .map((flatAgentChatChannelRole) => ({
                ...owner,
                universalIdentifier: toCopyUniversalIdentifier(
                  flatAgentChatChannelRole.universalIdentifier,
                ),
                channelUniversalIdentifier:
                  flatAgentChatChannelRole.channelUniversalIdentifier,
              })),
          ),
        }
      : {}),
  };
};

// From is the current grant, to is the grant holding grantPermissions: the builder diffs them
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
