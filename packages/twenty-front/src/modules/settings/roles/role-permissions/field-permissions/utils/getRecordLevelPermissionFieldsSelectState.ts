import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type FieldRestrictionsManifest } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { getFieldLockedReason } from '@/settings/roles/role-permissions/field-permissions/utils/getFieldLockedReason';
import { getUserFacingFieldMetadataItemsSortedByLabel } from '@/settings/roles/role-permissions/field-permissions/utils/getUserFacingFieldMetadataItemsSortedByLabel';
import { isFieldAllowed } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowed';

const getRoleWideLockedReason = ({
  objectFieldRestrictions: fieldRestrictions,
  fieldUniversalIdentifier,
  mode,
}: {
  objectFieldRestrictions: FieldRestrictionsManifest | undefined;
  fieldUniversalIdentifier: string;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined => {
  const field = { fieldRestrictions, fieldUniversalIdentifier };

  if (!isFieldAllowed({ ...field, mode: 'read' })) {
    return msg`Can't be seen on any record`;
  }

  return isFieldAllowed({ ...field, mode })
    ? undefined
    : msg`Can't be edited on any record`;
};

export const getRecordLevelPermissionFieldsSelectState = ({
  objectMetadataItem,
  objectFieldRestrictions,
  ruleFieldRestrictions,
  mode,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectFieldRestrictions: FieldRestrictionsManifest | undefined;
  ruleFieldRestrictions: FieldRestrictionsManifest | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): SettingsRoleFieldsSelectState => {
  const fieldMetadataItems =
    getUserFacingFieldMetadataItemsSortedByLabel(objectMetadataItem);
  const allowedFieldIds: string[] = [];
  const lockedReasonByFieldId: Record<string, MessageDescriptor> = {};

  for (const field of fieldMetadataItems) {
    const roleWideLockedReason = getRoleWideLockedReason({
      objectFieldRestrictions,
      fieldUniversalIdentifier: field.universalIdentifier,
      mode,
    });

    if (isDefined(roleWideLockedReason)) {
      lockedReasonByFieldId[field.id] = roleWideLockedReason;
      continue;
    }

    if (
      isFieldAllowed({
        fieldRestrictions: ruleFieldRestrictions,
        fieldUniversalIdentifier: field.universalIdentifier,
        mode,
      })
    ) {
      allowedFieldIds.push(field.id);
    }

    const lockedReason = getFieldLockedReason({
      field,
      fieldRestrictions: ruleFieldRestrictions,
      mode,
      // The server rejects these on a record-level permission: an unreadable column reads as null
      isAlwaysAllowed:
        field.isNullable === false ||
        field.type === FieldMetadataType.MORPH_RELATION,
    });

    if (isDefined(lockedReason)) {
      lockedReasonByFieldId[field.id] = lockedReason;
    }
  }

  return { fieldMetadataItems, allowedFieldIds, lockedReasonByFieldId };
};
