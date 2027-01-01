import {
  getApplicationGrantRoleUniversalIdentifier,
  getObjectPermissionUniversalIdentifier,
  type RolePermissionGrants,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4, v5 } from 'uuid';

import { type ApplicationGrantRoleFlatEntityMaps } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-flat-entity-maps.type';
import { type ApplicationGrantRoleMetadataName } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-metadata-name.type';
import { computeApplicationGrantRoleLabel } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-label.util';
import { fromInboxChannelRoleToUniversalFlatRolePermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-inbox-channel-role-to-universal-flat-role-permission-flag.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-universal-flat-entity-by-universal-identifiers-maps-or-throw.util';
import { fromApplicationPermissionGrantToUniversalFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-application-permission-grant-to-universal-flat-role-application.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

type ApplicationGrantRoleUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  MetadataToFlatEntityMapsKey<ApplicationGrantRoleMetadataName>
>;

type GrantRoleInboxChannelRoleUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  'flatAgentChatChannelRoleMaps'
>;

type RolePermissionUniversalFlatEntityMaps = Omit<
  ApplicationGrantRoleUniversalFlatEntityMaps,
  'flatRoleMaps' | 'flatRoleTargetMaps'
>;

type BuildApplicationGrantRoleFromToFlatEntityMapsArgs = {
  targetFlatApplication: Pick<FlatApplication, 'name' | 'universalIdentifier'>;
  // An OAuth client requests nothing
  requestedFlatRole: FlatRole | undefined;
  existingGrantRole:
    | { flatRole: FlatRole; flatRoleTarget: FlatRoleTarget }
    | undefined;
  workspaceCustomApplicationUniversalIdentifier: string;
  flatEntityMaps: ApplicationGrantRoleFlatEntityMaps;
  // Optional for the 2.57 backfill command, which ran before app channels existed
  flatAgentChatChannelRoleMaps?: AllFlatEntityMaps['flatAgentChatChannelRoleMaps'];
  grantPermissions: RolePermissionGrants;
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
  flatRoleApplicationMaps:
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
      universalFlatEntityMaps: flatEntityMaps.flatRoleApplicationMaps,
      universalIdentifiers: flatRole.roleApplicationUniversalIdentifiers,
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
        flatRoleApplicationMaps: toUniversalFlatEntityMaps([]),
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
  flatRole: FlatRole | undefined;
  flatObjectPermissionMaps: ApplicationGrantRoleFlatEntityMaps['flatObjectPermissionMaps'];
}): Map<string, string> =>
  new Map(
    (flatRole?.objectPermissionUniversalIdentifiers ?? [])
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
    flatRole: FlatRole | undefined;
    flatRolePermissionFlagMaps: ApplicationGrantRoleFlatEntityMaps['flatRolePermissionFlagMaps'];
  }): Map<string, string> =>
    new Map(
      (flatRole?.rolePermissionFlagUniversalIdentifiers ?? [])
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
  grantPermissions: RolePermissionGrants;
  requestedFlatRole: FlatRole | undefined;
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

  const grantRoleObjectPermissionUniversalIdentifiers =
    findObjectPermissionUniversalIdentifierByObjectUniversalIdentifier({
      flatRole: existingGrantRole?.flatRole,
      flatObjectPermissionMaps: flatEntityMaps.flatObjectPermissionMaps,
    });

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
        (isDefined(requestedFlatRole)
          ? getObjectPermissionUniversalIdentifier({
              applicationUniversalIdentifier:
                requestedFlatRole.applicationUniversalIdentifier,
              roleUniversalIdentifier: requestedFlatRole.universalIdentifier,
              objectUniversalIdentifier,
            })
          : objectUniversalIdentifier),
    );
  };

  const requestedRolePermissionFlagUniversalIdentifiers =
    findRolePermissionFlagUniversalIdentifierByPermissionFlagUniversalIdentifier(
      {
        flatRole: requestedFlatRole,
        flatRolePermissionFlagMaps: flatEntityMaps.flatRolePermissionFlagMaps,
      },
    );

  const grantRolePermissionFlagUniversalIdentifiers =
    findRolePermissionFlagUniversalIdentifierByPermissionFlagUniversalIdentifier(
      {
        flatRole: existingGrantRole?.flatRole,
        flatRolePermissionFlagMaps: flatEntityMaps.flatRolePermissionFlagMaps,
      },
    );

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
      (grantPermissions.recordsPermissions?.objects ?? []).map(
        (objectRecordsPermissions) => ({
          ...owner,
          universalIdentifier: toObjectPermissionUniversalIdentifier(
            objectRecordsPermissions.objectUniversalIdentifier,
          ),
          objectMetadataUniversalIdentifier:
            objectRecordsPermissions.objectUniversalIdentifier,
          canReadObjectRecords:
            objectRecordsPermissions.canReadAllRecords ?? null,
          canCreateObjectRecords:
            objectRecordsPermissions.canCreateAllRecords ?? null,
          canUpdateObjectRecords:
            objectRecordsPermissions.canUpdateAllRecords ?? null,
          canSoftDeleteObjectRecords:
            objectRecordsPermissions.canSoftDeleteAllRecords ?? null,
          canDestroyObjectRecords:
            objectRecordsPermissions.canDestroyAllRecords ?? null,
        }),
      ),
    ),
    flatRolePermissionFlagMaps: toUniversalFlatEntityMaps(
      (grantPermissions.permissionFlagUniversalIdentifiers ?? []).map(
        (permissionFlagUniversalIdentifier) => ({
          ...owner,
          universalIdentifier: toRolePermissionFlagUniversalIdentifier(
            permissionFlagUniversalIdentifier,
          ),
          permissionFlagUniversalIdentifier,
          scope: 'ALL_ITEMS' as const,
          workflowUniversalIdentifier: null,
          inboxChannelUniversalIdentifier: null,
          agentUniversalIdentifier: null,
          viewUniversalIdentifier: null,
          pageLayoutUniversalIdentifier: null,
        }),
      ),
    ),
    flatRoleApplicationMaps: toUniversalFlatEntityMaps(
      (grantPermissions.applicationPermissions ?? []).map(
        (applicationPermissionGrant) =>
          fromApplicationPermissionGrantToUniversalFlatRoleApplication({
            applicationPermissionGrant,
            roleUniversalIdentifier: owner.roleUniversalIdentifier,
            applicationUniversalIdentifier:
              owner.applicationUniversalIdentifier,
            now: owner.createdAt,
          }),
      ),
    ),
    flatFieldPermissionMaps: toUniversalFlatEntityMaps([]),
    flatRowLevelPermissionPredicateGroupMaps: toUniversalFlatEntityMaps([]),
    flatRowLevelPermissionPredicateMaps: toUniversalFlatEntityMaps([]),
  };
};

const findInboxChannelRoleUniversalFlatEntityMaps = ({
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
  Partial<GrantRoleInboxChannelRoleUniversalFlatEntityMaps> => {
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

  const requestedInboxChannelRoles = isDefined(flatAgentChatChannelRoleMaps)
    ? Object.values(
        findInboxChannelRoleUniversalFlatEntityMaps({
          flatRole: requestedFlatRole,
          flatAgentChatChannelRoleMaps,
        }).byUniversalIdentifier,
      ).filter(isDefined)
    : [];
  const rolePermissionMaps = buildGrantRolePermissionUniversalFlatEntityMaps({
    grantPermissions,
    requestedFlatRole,
    existingGrantRole,
    flatEntityMaps,
    owner,
    toCopyUniversalIdentifier,
  });

  return {
    flatRoleMaps: toUniversalFlatEntityMaps([
      {
        ...grantRoleIdentity,
        applicationUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        description: requestedFlatRole?.description ?? null,
        icon: requestedFlatRole?.icon ?? null,
        canReadAllObjectRecords:
          grantPermissions.recordsPermissions?.canReadAllRecords ?? false,
        canCreateAllObjectRecords:
          grantPermissions.recordsPermissions?.canCreateAllRecords ?? false,
        canUpdateAllObjectRecords:
          grantPermissions.recordsPermissions?.canUpdateAllRecords ?? false,
        canSoftDeleteAllObjectRecords:
          grantPermissions.recordsPermissions?.canSoftDeleteAllRecords ?? false,
        canDestroyAllObjectRecords:
          grantPermissions.recordsPermissions?.canDestroyAllRecords ?? false,
        canUpdateAllSettings: grantPermissions.canUpdateAllSettings ?? false,
        canAccessAllTools: grantPermissions.canAccessAllTools ?? false,
        canAccessAllInboxChannels:
          grantPermissions.canAccessAllInboxChannels ?? false,
        canAccessAllApplications:
          grantPermissions.canAccessAllApplications ?? false,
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
        roleApplicationUniversalIdentifiers: [],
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
        viewUniversalIdentifier: null,
        pageLayoutUniversalIdentifier: null,
        apiKeyId: null,
        webhookUniversalIdentifier: null,
        workflowUniversalIdentifier: null,
        targetApplicationUniversalIdentifier:
          targetFlatApplication.universalIdentifier,
      },
    ]),
    ...rolePermissionMaps,
    flatRolePermissionFlagMaps: toUniversalFlatEntityMaps([
      ...Object.values(
        rolePermissionMaps.flatRolePermissionFlagMaps.byUniversalIdentifier,
      ).filter(isDefined),
      ...requestedInboxChannelRoles.map(({ channelUniversalIdentifier }) =>
        fromInboxChannelRoleToUniversalFlatRolePermissionFlag({
          inboxChannelUniversalIdentifier: channelUniversalIdentifier,
          roleUniversalIdentifier: owner.roleUniversalIdentifier,
          applicationUniversalIdentifier: owner.applicationUniversalIdentifier,
          now,
        }),
      ),
    ]),
    ...(isDefined(flatAgentChatChannelRoleMaps)
      ? {
          flatAgentChatChannelRoleMaps: toUniversalFlatEntityMaps(
            requestedInboxChannelRoles.map((flatInboxChannelRole) => ({
              ...owner,
              universalIdentifier: toCopyUniversalIdentifier(
                flatInboxChannelRole.universalIdentifier,
              ),
              channelUniversalIdentifier:
                flatInboxChannelRole.channelUniversalIdentifier,
            })),
          ),
        }
      : {}),
  };
};

// A flat role only lists the permissions it holds on every item
const findInboxChannelRolePermissionFlags = ({
  existingGrantRole,
  flatRolePermissionFlagMaps,
}: Pick<
  BuildApplicationGrantRoleFromToFlatEntityMapsArgs,
  'existingGrantRole'
> &
  Pick<
    BuildApplicationGrantRoleFromToFlatEntityMapsArgs['flatEntityMaps'],
    'flatRolePermissionFlagMaps'
  >) =>
  isDefined(existingGrantRole)
    ? Object.values(flatRolePermissionFlagMaps.byUniversalIdentifier)
        .filter(isDefined)
        .filter(
          ({ roleUniversalIdentifier, inboxChannelUniversalIdentifier }) =>
            roleUniversalIdentifier ===
              existingGrantRole.flatRole.universalIdentifier &&
            isDefined(inboxChannelUniversalIdentifier),
        )
    : [];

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
      from: toUniversalFlatEntityMaps([
        ...Object.values(
          from.flatRolePermissionFlagMaps.byUniversalIdentifier,
        ).filter(isDefined),
        ...findInboxChannelRolePermissionFlags({
          existingGrantRole: args.existingGrantRole,
          flatRolePermissionFlagMaps:
            args.flatEntityMaps.flatRolePermissionFlagMaps,
        }),
      ]),
      to: to.flatRolePermissionFlagMaps,
    },
    flatRoleApplicationMaps: {
      from: from.flatRoleApplicationMaps,
      to: to.flatRoleApplicationMaps,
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
            from: findInboxChannelRoleUniversalFlatEntityMaps({
              flatRole: args.existingGrantRole?.flatRole,
              flatAgentChatChannelRoleMaps: args.flatAgentChatChannelRoleMaps,
            }),
            to: to.flatAgentChatChannelRoleMaps,
          },
        }
      : {}),
  };
};
