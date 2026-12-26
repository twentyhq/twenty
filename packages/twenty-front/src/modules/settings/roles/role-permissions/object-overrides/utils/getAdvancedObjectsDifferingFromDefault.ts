import {
  type FieldRestrictionsManifest,
  type RoleManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleRecordsGrantKeyByOperation';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { getRulePredicates } from '@/settings/roles/role-permissions/object-overrides/utils/getRulePredicates';

const RECORDS_GRANT_KEYS = Object.values(
  SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION,
);

const serializeFieldRestrictions = ({
  unreadableFields = [],
  uneditableFields = [],
}: FieldRestrictionsManifest = {}) => [
  unreadableFields.toSorted(),
  uneditableFields.toSorted(),
];

// Without identifiers and positions, which a default rule generates
const serializeRule = (rule: RowLevelRecordsPermissionsManifest) =>
  JSON.stringify([
    rule.canReadRecords ?? false,
    rule.canCreateRecords ?? false,
    rule.canUpdateRecords ?? false,
    rule.canSoftDeleteRecords ?? false,
    rule.canDestroyRecords ?? false,
    (rule.predicateGroups ?? [])
      .map(({ logicalOperator }) => logicalOperator)
      .toSorted(),
    getRulePredicates(rule)
      .map((predicate) =>
        JSON.stringify([
          predicate.fieldUniversalIdentifier,
          predicate.relationFieldUniversalIdentifier ?? null,
          predicate.operand,
          predicate.value ?? null,
          predicate.subFieldName ?? null,
          predicate.workspaceMemberFieldUniversalIdentifier ?? null,
          predicate.workspaceMemberSubFieldName ?? null,
        ]),
      )
      .toSorted(),
    serializeFieldRestrictions(rule),
  ]);

const serializeObject = (objectReference: {
  role: RoleManifest;
  objectUniversalIdentifier: string;
}) => {
  const object = getObjectRecordsPermissions(objectReference);

  return JSON.stringify([
    RECORDS_GRANT_KEYS.map((grantKey) => object?.[grantKey] ?? null),
    serializeFieldRestrictions(object),
    (object?.rowLevelRecordsPermissions ?? []).map(serializeRule).toSorted(),
  ]);
};

export const getAdvancedObjectsDifferingFromDefault = <
  TObjectMetadataItem extends Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier'
  >,
>({
  role,
  advancedObjectMetadataItems,
  canUseRowLevelPermissions,
}: {
  role: RoleManifest;
  advancedObjectMetadataItems: TObjectMetadataItem[];
  canUseRowLevelPermissions: boolean;
}): TObjectMetadataItem[] => {
  const defaultRole = getRoleWithDefaultAdvancedObjectPermissions({
    role,
    advancedObjectMetadataItems,
    canUseRowLevelPermissions,
  });

  return advancedObjectMetadataItems.filter(
    ({ universalIdentifier: objectUniversalIdentifier }) =>
      serializeObject({ role, objectUniversalIdentifier }) !==
      serializeObject({ role: defaultRole, objectUniversalIdentifier }),
  );
};
