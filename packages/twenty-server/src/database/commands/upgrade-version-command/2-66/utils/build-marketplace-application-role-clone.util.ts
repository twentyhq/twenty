import omit from 'lodash.omit';
import {
  computeDeterministicUuid,
  getRolePermissionFlagUniversalIdentifier,
} from 'twenty-shared/application';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { v5 } from 'uuid';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-universal-flat-entity-by-universal-identifiers-maps-or-throw.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { CHANNEL_RECORD_RULE_UNIVERSAL_IDENTIFIER_SEEDS } from 'src/engine/permissions/channel-visibility/constants/channel-record-rule-universal-identifier-seeds.constant';
import { getChannelRecordRuleUniversalIdentifier } from 'src/engine/permissions/channel-visibility/utils/get-channel-record-rule-universal-identifier.util';
import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';

export type MarketplaceApplicationRoleCloneFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  | 'flatRoleMaps'
  | 'flatObjectPermissionMaps'
  | 'flatFieldPermissionMaps'
  | 'flatRolePermissionFlagMaps'
  | 'flatRowLevelPermissionRuleMaps'
  | 'flatRowLevelPermissionPredicateGroupMaps'
  | 'flatRowLevelPermissionPredicateMaps'
  | 'flatAgentChatChannelRoleMaps'
>;

const findRoleRows = <TFlatEntity extends SyncableFlatEntity>(
  flatEntityMaps: UniversalFlatEntityMaps<TFlatEntity>,
  universalIdentifiers: string[],
): TFlatEntity[] =>
  Object.values(
    getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow<TFlatEntity>({
      universalFlatEntityMaps: flatEntityMaps,
      universalIdentifiers,
    }).byUniversalIdentifier,
  ).filter(isDefined);

export type MarketplaceApplicationRoleClone = {
  role: MetadataUniversalFlatEntity<'role'> & { id: string };
  objectPermissions: MetadataUniversalFlatEntity<'objectPermission'>[];
  fieldPermissions: MetadataUniversalFlatEntity<'fieldPermission'>[];
  rolePermissionFlags: MetadataUniversalFlatEntity<'rolePermissionFlag'>[];
  rowLevelPermissionRules: MetadataUniversalFlatEntity<'rowLevelPermissionRule'>[];
  rowLevelPermissionPredicateGroups: MetadataUniversalFlatEntity<'rowLevelPermissionPredicateGroup'>[];
  rowLevelPermissionPredicates: MetadataUniversalFlatEntity<'rowLevelPermissionPredicate'>[];
  agentChatChannelRoles: MetadataUniversalFlatEntity<'agentChatChannelRole'>[];
};

type CloneAssignability = Pick<
  FlatRole,
  'canBeAssignedToUsers' | 'canBeAssignedToApiKeys' | 'canBeAssignedToAgents'
>;

const FLAT_ONLY_PROPERTIES = ['id', 'applicationId', 'workspaceId'] as const;

export const getMarketplaceApplicationRoleCloneUniversalIdentifier = ({
  originalRoleUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  originalRoleUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'role',
    value: `${originalRoleUniversalIdentifier}:MARKETPLACE_APPLICATION_ROLE_CLONE`,
    applicationUniversalIdentifier:
      workspaceCustomApplicationUniversalIdentifier,
  });

export const computeMarketplaceApplicationRoleCloneLabel = ({
  originalLabel,
  takenLabels,
}: {
  originalLabel: string;
  takenLabels: Set<string>;
}): string => {
  const baseLabel = `${originalLabel} copy`;
  let label = baseLabel;

  for (let suffix = 2; takenLabels.has(label); suffix++) {
    label = `${baseLabel} ${suffix}`;
  }

  return label;
};

export const buildMarketplaceApplicationRoleClone = ({
  originalFlatRole,
  cloneRoleId,
  label,
  assignability,
  workspaceCustomApplicationUniversalIdentifier,
  flatEntityMaps,
  now,
}: {
  originalFlatRole: FlatRole;
  cloneRoleId: string;
  label: string;
  assignability: CloneAssignability;
  workspaceCustomApplicationUniversalIdentifier: string;
  flatEntityMaps: MarketplaceApplicationRoleCloneFlatEntityMaps;
  now: string;
}): MarketplaceApplicationRoleClone => {
  const cloneRoleUniversalIdentifier =
    getMarketplaceApplicationRoleCloneUniversalIdentifier({
      originalRoleUniversalIdentifier: originalFlatRole.universalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    });

  // 2.64 channel visibility rows keep their derivation from the role, so billing cleanup still recognizes them
  const findChannelRecordRuleCloneUniversalIdentifier = (
    sourceUniversalIdentifier: string,
  ) =>
    CHANNEL_RECORD_RULE_UNIVERSAL_IDENTIFIER_SEEDS.flatMap(
      (ruleUniversalIdentifierSeed) =>
        (['rule', 'group', 'predicate'] as const).map((kind) =>
          getChannelRecordRuleUniversalIdentifier({
            ruleUniversalIdentifierSeed,
            roleUniversalIdentifier: originalFlatRole.universalIdentifier,
            kind,
          }) === sourceUniversalIdentifier
            ? getChannelRecordRuleUniversalIdentifier({
                ruleUniversalIdentifierSeed,
                roleUniversalIdentifier: cloneRoleUniversalIdentifier,
                kind,
              })
            : undefined,
        ),
    ).find(isDefined);

  // Copies are keyed on their source, so a later run finds the same rows
  const toCloneUniversalIdentifier = (sourceUniversalIdentifier: string) =>
    findChannelRecordRuleCloneUniversalIdentifier(sourceUniversalIdentifier) ??
    v5(sourceUniversalIdentifier, cloneRoleUniversalIdentifier);

  const toCloneReference = (sourceUniversalIdentifier: string | null) =>
    isDefined(sourceUniversalIdentifier)
      ? toCloneUniversalIdentifier(sourceUniversalIdentifier)
      : null;

  const copy = <T extends AllMetadataName>(
    metadataName: T,
    source: MetadataFlatEntity<T>,
  ) =>
    ({
      ...omit(source, FLAT_ONLY_PROPERTIES),
      ...getUniversalFlatEntityEmptyForeignKeyAggregators({ metadataName }),
      universalIdentifier: toCloneUniversalIdentifier(
        source.universalIdentifier,
      ),
      applicationUniversalIdentifier:
        workspaceCustomApplicationUniversalIdentifier,
      roleUniversalIdentifier: cloneRoleUniversalIdentifier,
      createdAt: now,
      updatedAt: now,
    }) as unknown as MetadataUniversalFlatEntity<T>;

  const objectPermissions = findRoleRows(
    flatEntityMaps.flatObjectPermissionMaps,
    originalFlatRole.objectPermissionUniversalIdentifiers,
  ).map((source) => copy('objectPermission', source));

  const rolePermissionFlags = findRoleRows(
    flatEntityMaps.flatRolePermissionFlagMaps,
    originalFlatRole.rolePermissionFlagUniversalIdentifiers,
  ).map((source) => ({
    ...copy('rolePermissionFlag', source),
    // Derived like the custom app sync does, so pulling then syncing it back finds the grant
    universalIdentifier: getRolePermissionFlagUniversalIdentifier({
      applicationUniversalIdentifier:
        workspaceCustomApplicationUniversalIdentifier,
      roleUniversalIdentifier: cloneRoleUniversalIdentifier,
      permissionFlagUniversalIdentifier:
        source.permissionFlagUniversalIdentifier,
    }),
  }));

  const predicateGroups = findRoleRows(
    flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
    originalFlatRole.rowLevelPermissionPredicateGroupUniversalIdentifiers,
  );
  const predicateGroupByUniversalIdentifier = new Map(
    predicateGroups.map((group) => [group.universalIdentifier, group]),
  );

  // Rows in a soft-deleted group, or below one, are not copied
  const isInDeletedPredicateGroup = (
    predicateGroupUniversalIdentifier: string | null,
  ): boolean => {
    const predicateGroup = isDefined(predicateGroupUniversalIdentifier)
      ? predicateGroupByUniversalIdentifier.get(
          predicateGroupUniversalIdentifier,
        )
      : undefined;

    return (
      isDefined(predicateGroup) &&
      (isDefined(predicateGroup.deletedAt) ||
        isInDeletedPredicateGroup(
          predicateGroup.parentRowLevelPermissionPredicateGroupUniversalIdentifier,
        ))
    );
  };

  const rowLevelPermissionPredicateGroups = predicateGroups
    .filter(
      ({ universalIdentifier }) =>
        !isInDeletedPredicateGroup(universalIdentifier),
    )
    .map((source) => ({
      ...copy('rowLevelPermissionPredicateGroup', source),
      parentRowLevelPermissionPredicateGroupUniversalIdentifier:
        toCloneReference(
          source.parentRowLevelPermissionPredicateGroupUniversalIdentifier,
        ),
      rowLevelPermissionRuleUniversalIdentifier: toCloneReference(
        source.rowLevelPermissionRuleUniversalIdentifier,
      ),
    }));

  const fieldPermissions = findRoleRows(
    flatEntityMaps.flatFieldPermissionMaps,
    originalFlatRole.fieldPermissionUniversalIdentifiers,
  )
    .filter(
      (source) =>
        !isInDeletedPredicateGroup(
          source.rowLevelPermissionPredicateGroupUniversalIdentifier,
        ),
    )
    .map((source) => ({
      ...copy('fieldPermission', source),
      rowLevelPermissionPredicateGroupUniversalIdentifier: toCloneReference(
        source.rowLevelPermissionPredicateGroupUniversalIdentifier,
      ),
      rowLevelPermissionRuleUniversalIdentifier: toCloneReference(
        source.rowLevelPermissionRuleUniversalIdentifier,
      ),
    }));

  const rowLevelPermissionRules = findRoleRows(
    flatEntityMaps.flatRowLevelPermissionRuleMaps,
    originalFlatRole.rowLevelPermissionRuleUniversalIdentifiers,
  ).map((source) => copy('rowLevelPermissionRule', source));

  const rowLevelPermissionPredicates = findRoleRows(
    flatEntityMaps.flatRowLevelPermissionPredicateMaps,
    originalFlatRole.rowLevelPermissionPredicateUniversalIdentifiers,
  )
    .filter(
      (source) =>
        !isDefined(source.deletedAt) &&
        !isInDeletedPredicateGroup(
          source.rowLevelPermissionPredicateGroupUniversalIdentifier,
        ),
    )
    .map((source) => ({
      ...copy('rowLevelPermissionPredicate', source),
      rowLevelPermissionPredicateGroupUniversalIdentifier: toCloneReference(
        source.rowLevelPermissionPredicateGroupUniversalIdentifier,
      ),
      rowLevelPermissionRuleUniversalIdentifier: toCloneReference(
        source.rowLevelPermissionRuleUniversalIdentifier,
      ),
    }));

  const agentChatChannelRoles = findRoleRows(
    flatEntityMaps.flatAgentChatChannelRoleMaps,
    originalFlatRole.agentChatChannelRoleUniversalIdentifiers,
  ).map((source) => copy('agentChatChannelRole', source));

  return {
    role: {
      ...omit(originalFlatRole, FLAT_ONLY_PROPERTIES),
      ...getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'role',
      }),
      ...assignability,
      id: cloneRoleId,
      universalIdentifier: cloneRoleUniversalIdentifier,
      applicationUniversalIdentifier:
        workspaceCustomApplicationUniversalIdentifier,
      label,
      isSystemSideEffect: false,
      canBeAssignedToApplications: false,
      createdAt: now,
      updatedAt: now,
    } as unknown as MarketplaceApplicationRoleClone['role'],
    objectPermissions,
    fieldPermissions,
    rolePermissionFlags,
    rowLevelPermissionRules,
    rowLevelPermissionPredicateGroups,
    rowLevelPermissionPredicates,
    agentChatChannelRoles,
  };
};
