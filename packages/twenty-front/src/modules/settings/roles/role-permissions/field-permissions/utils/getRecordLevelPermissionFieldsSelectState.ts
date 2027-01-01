import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type FieldRestrictionsManifest } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { getReadOnlyFieldLockedReason } from '@/settings/roles/role-permissions/field-permissions/utils/getReadOnlyFieldLockedReason';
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

const getLockedReason = ({
  field,
  fieldRestrictions,
  mode,
}: {
  field: Pick<
    FieldMetadataItem,
    | 'isUIEditable'
    | 'isNullable'
    | 'type'
    | 'name'
    | 'isSystem'
    | 'universalIdentifier'
  >;
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined => {
  const readOnlyFieldLockedReason = getReadOnlyFieldLockedReason({
    field,
    fieldRestrictions,
    mode,
  });

  if (isDefined(readOnlyFieldLockedReason)) {
    return readOnlyFieldLockedReason;
  }

  // The server rejects these on a record-level permission: an unreadable column reads as null
  if (
    field.isNullable === false ||
    field.type === FieldMetadataType.MORPH_RELATION
  ) {
    return mode === 'read' ? msg`Always visible` : msg`Always editable`;
  }

  if (
    mode === 'update' &&
    !isFieldAllowed({
      fieldRestrictions,
      fieldUniversalIdentifier: field.universalIdentifier,
      mode: 'read',
    })
  ) {
    return msg`Can't be seen`;
  }

  return undefined;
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

    const lockedReason = getLockedReason({
      field,
      fieldRestrictions: ruleFieldRestrictions,
      mode,
    });

    if (isDefined(lockedReason)) {
      lockedReasonByFieldId[field.id] = lockedReason;
    }
  }

  return { fieldMetadataItems, allowedFieldIds, lockedReasonByFieldId };
};
