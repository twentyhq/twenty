import {
  computeDeterministicUuid,
  getRolePermissionFlagUniversalIdentifier,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v5 } from 'uuid';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { CHANNEL_RECORD_RULE_UNIVERSAL_IDENTIFIER_SEEDS } from 'src/engine/permissions/channel-visibility/constants/channel-record-rule-universal-identifier-seeds.constant';
import { getChannelRecordRuleUniversalIdentifier } from 'src/engine/permissions/channel-visibility/utils/get-channel-record-rule-universal-identifier.util';

export type StandaloneRoleHandoverTableName =
  | 'role'
  | 'objectPermission'
  | 'fieldPermission'
  | 'rolePermissionFlag'
  | 'rowLevelPermissionRule'
  | 'rowLevelPermissionPredicateGroup'
  | 'rowLevelPermissionPredicate'
  | 'inboxChannelRole'
  | 'roleTarget';

export type StandaloneRoleHandoverRow = {
  tableName: StandaloneRoleHandoverTableName;
  id: string;
  universalIdentifier: string;
};

export type StandaloneRoleHandover = {
  flatRole: FlatRole;
  label: string;
  rows: StandaloneRoleHandoverRow[];
};

export type StandaloneRoleHandoverFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  | 'flatObjectPermissionMaps'
  | 'flatFieldPermissionMaps'
  | 'flatRolePermissionFlagMaps'
  | 'flatRowLevelPermissionRuleMaps'
  | 'flatRowLevelPermissionPredicateGroupMaps'
  | 'flatRowLevelPermissionPredicateMaps'
  | 'flatAgentChatChannelRoleMaps'
  | 'flatRoleTargetMaps'
>;

export const getHandedOverRoleUniversalIdentifier = ({
  originalRoleUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  originalRoleUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'role',
    value: `${originalRoleUniversalIdentifier}:HANDED_OVER_TO_WORKSPACE`,
    applicationUniversalIdentifier:
      workspaceCustomApplicationUniversalIdentifier,
  });

// A new universal identifier and label let a later app version still declare the role without colliding with this one
export const planStandaloneRoleHandover = ({
  flatRole,
  label,
  workspaceCustomApplicationUniversalIdentifier,
  flatEntityMaps,
}: {
  flatRole: FlatRole;
  label: string;
  workspaceCustomApplicationUniversalIdentifier: string;
  flatEntityMaps: StandaloneRoleHandoverFlatEntityMaps;
}): StandaloneRoleHandover => {
  const handedOverRoleUniversalIdentifier =
    getHandedOverRoleUniversalIdentifier({
      originalRoleUniversalIdentifier: flatRole.universalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    });

  // Rows whose identifier the sync or 2.64 derives from the role keep that derivation, so they are still recognized
  const deriveChannelRecordRuleUniversalIdentifier =
    (kind: 'rule' | 'group' | 'predicate') =>
    ({ universalIdentifier }: { universalIdentifier: string }) => {
      const ruleUniversalIdentifierSeed =
        CHANNEL_RECORD_RULE_UNIVERSAL_IDENTIFIER_SEEDS.find(
          (seed) =>
            getChannelRecordRuleUniversalIdentifier({
              ruleUniversalIdentifierSeed: seed,
              roleUniversalIdentifier: flatRole.universalIdentifier,
              kind,
            }) === universalIdentifier,
        );

      return isDefined(ruleUniversalIdentifierSeed)
        ? getChannelRecordRuleUniversalIdentifier({
            ruleUniversalIdentifierSeed,
            roleUniversalIdentifier: handedOverRoleUniversalIdentifier,
            kind,
          })
        : undefined;
    };

  const toRows = <
    TFlatEntity extends {
      id: string;
      universalIdentifier: string;
      applicationUniversalIdentifier: string;
    },
  >(
    tableName: StandaloneRoleHandoverTableName,
    flatEntityMaps: {
      byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
    },
    universalIdentifiers: string[],
    deriveUniversalIdentifier: (
      flatEntity: TFlatEntity,
    ) => string | undefined = () => undefined,
  ): StandaloneRoleHandoverRow[] =>
    universalIdentifiers
      .map(
        (universalIdentifier) =>
          flatEntityMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .filter(
        ({ applicationUniversalIdentifier }) =>
          applicationUniversalIdentifier ===
          flatRole.applicationUniversalIdentifier,
      )
      .map((flatEntity) => ({
        tableName,
        id: flatEntity.id,
        universalIdentifier:
          deriveUniversalIdentifier(flatEntity) ??
          v5(flatEntity.universalIdentifier, handedOverRoleUniversalIdentifier),
      }));

  return {
    flatRole,
    label,
    rows: [
      {
        tableName: 'role',
        id: flatRole.id,
        universalIdentifier: handedOverRoleUniversalIdentifier,
      },
      ...toRows(
        'objectPermission',
        flatEntityMaps.flatObjectPermissionMaps,
        flatRole.objectPermissionUniversalIdentifiers,
      ),
      ...toRows(
        'fieldPermission',
        flatEntityMaps.flatFieldPermissionMaps,
        flatRole.fieldPermissionUniversalIdentifiers,
      ),
      ...toRows(
        'rolePermissionFlag',
        flatEntityMaps.flatRolePermissionFlagMaps,
        flatRole.rolePermissionFlagUniversalIdentifiers,
        ({ permissionFlagUniversalIdentifier }) =>
          getRolePermissionFlagUniversalIdentifier({
            applicationUniversalIdentifier:
              workspaceCustomApplicationUniversalIdentifier,
            roleUniversalIdentifier: handedOverRoleUniversalIdentifier,
            permissionFlagUniversalIdentifier,
          }),
      ),
      ...toRows(
        'rowLevelPermissionRule',
        flatEntityMaps.flatRowLevelPermissionRuleMaps,
        flatRole.rowLevelPermissionRuleUniversalIdentifiers,
        deriveChannelRecordRuleUniversalIdentifier('rule'),
      ),
      ...toRows(
        'rowLevelPermissionPredicateGroup',
        flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
        flatRole.rowLevelPermissionPredicateGroupUniversalIdentifiers,
        deriveChannelRecordRuleUniversalIdentifier('group'),
      ),
      ...toRows(
        'rowLevelPermissionPredicate',
        flatEntityMaps.flatRowLevelPermissionPredicateMaps,
        flatRole.rowLevelPermissionPredicateUniversalIdentifiers,
        deriveChannelRecordRuleUniversalIdentifier('predicate'),
      ),
      ...toRows(
        'inboxChannelRole',
        flatEntityMaps.flatAgentChatChannelRoleMaps,
        flatRole.agentChatChannelRoleUniversalIdentifiers,
      ),
      ...toRows(
        'roleTarget',
        flatEntityMaps.flatRoleTargetMaps,
        flatRole.roleTargetUniversalIdentifiers,
      ),
    ],
  };
};
