import {
  type DeclaredRoleGrants,
  type EffectiveGrants,
  type EffectiveObjectGrants,
} from '@/application/effectiveGrantsType';
import { type RecordsPermissions } from '@/application/recordsPermissionActionType';
import { type RoleAccess } from '@/application/roleAccessType';
import { type RowLevelRecordsPermissionsManifest } from '@/application/roleManifestType';
import { buildRecordsPermissions } from '@/application/utils/buildRecordsPermissions';
import { buildRoleAccessFromGrants } from '@/application/utils/buildRoleAccessFromGrants';
import { getInboxChannelPermission } from '@/application/utils/getInboxChannelPermission';
import { getRowLevelRestrictionSignature } from '@/application/utils/getRowLevelRestrictionSignature';
import { resolveRecordsPermissions } from '@/application/utils/resolveRecordsPermissions';

const NO_RECORDS_PERMISSIONS = buildRecordsPermissions(() => false);

const addRowLevelRuleGrants = ({
  recordsPermissions,
  rule,
}: {
  recordsPermissions: RecordsPermissions;
  rule: RowLevelRecordsPermissionsManifest;
}): RecordsPermissions => {
  const ruleRecordsPermissions = resolveRecordsPermissions({
    declared: {
      canReadAllRecords: rule.canReadRecords,
      canCreateAllRecords: rule.canCreateRecords,
      canUpdateAllRecords: rule.canUpdateRecords,
      canSoftDeleteAllRecords: rule.canSoftDeleteRecords,
      canDestroyAllRecords: rule.canDestroyRecords,
    },
    defaults: NO_RECORDS_PERMISSIONS,
  });

  return buildRecordsPermissions(
    (action) => recordsPermissions[action] || ruleRecordsPermissions[action],
  );
};

export const resolveEffectiveGrants = ({
  grants,
  source = 'role',
}: {
  grants: DeclaredRoleGrants;
  source?: RoleAccess['source'];
}): EffectiveGrants => {
  const { objects = [], ...declaredRecordsPermissions } =
    grants.recordsPermissions ?? {};
  const recordsPermissions = resolveRecordsPermissions({
    declared: declaredRecordsPermissions,
    defaults: NO_RECORDS_PERMISSIONS,
  });

  return {
    recordsPermissions,
    objectGrantsByUniversalIdentifier: Object.fromEntries(
      objects.map(
        ({
          objectUniversalIdentifier,
          unreadableFields = [],
          uneditableFields = [],
          rowLevelRecordsPermissions = [],
          ...declaredObjectRecordsPermissions
        }): [string, EffectiveObjectGrants] => {
          const objectRecordsPermissions = resolveRecordsPermissions({
            declared: declaredObjectRecordsPermissions,
            defaults: recordsPermissions,
          });

          return [
            objectUniversalIdentifier,
            {
              recordsPermissions: objectRecordsPermissions,
              reachableRecordsPermissions: rowLevelRecordsPermissions.reduce(
                (reachableRecordsPermissions, rule) =>
                  addRowLevelRuleGrants({
                    recordsPermissions: reachableRecordsPermissions,
                    rule,
                  }),
                objectRecordsPermissions,
              ),
              unreadableFields,
              uneditableFields,
              rowLevelRestrictionSignature: getRowLevelRestrictionSignature({
                objectUniversalIdentifier,
                rules: rowLevelRecordsPermissions,
              }),
            },
          ];
        },
      ),
    ),
    roleAccess: buildRoleAccessFromGrants({ grants, source }),
    canAccessAllInboxChannels: getInboxChannelPermission(grants) ?? false,
  };
};

export const getEffectiveObjectGrants = ({
  effectiveGrants,
  objectUniversalIdentifier,
}: {
  effectiveGrants: EffectiveGrants;
  objectUniversalIdentifier: string;
}): EffectiveObjectGrants =>
  effectiveGrants.objectGrantsByUniversalIdentifier[
    objectUniversalIdentifier
  ] ?? {
    recordsPermissions: effectiveGrants.recordsPermissions,
    reachableRecordsPermissions: effectiveGrants.recordsPermissions,
    unreadableFields: [],
    uneditableFields: [],
    rowLevelRestrictionSignature: [],
  };
