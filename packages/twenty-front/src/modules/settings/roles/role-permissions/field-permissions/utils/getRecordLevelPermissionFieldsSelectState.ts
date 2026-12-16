import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { getReadOnlyFieldLockedReason } from '@/settings/roles/role-permissions/field-permissions/utils/getReadOnlyFieldLockedReason';
import { getUserFacingFieldMetadataItemsSortedByLabel } from '@/settings/roles/role-permissions/field-permissions/utils/getUserFacingFieldMetadataItemsSortedByLabel';
import { isFieldAllowedByFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowedByFieldPermission';
import { type FieldPermission } from '~/generated-metadata/graphql';

const getRoleWideLockedReason = ({
  roleFieldPermission,
  mode,
}: {
  roleFieldPermission: FieldPermission | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined => {
  if (roleFieldPermission?.canReadFieldValue === false) {
    return msg`Can't be seen on any record`;
  }

  if (mode === 'update' && roleFieldPermission?.canUpdateFieldValue === false) {
    return msg`Can't be edited on any record`;
  }

  return undefined;
};

const getLockedReason = ({
  field,
  fieldPermission,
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
  fieldPermission: FieldPermission | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined => {
  const hasReadRestriction = fieldPermission?.canReadFieldValue === false;

  const readOnlyFieldLockedReason = getReadOnlyFieldLockedReason({
    field,
    fieldPermission,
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

  if (mode === 'update' && hasReadRestriction) {
    return msg`Can't be seen`;
  }

  return undefined;
};

export const getRecordLevelPermissionFieldsSelectState = ({
  objectMetadataItem,
  roleFieldPermissions,
  recordLevelPermissionFieldPermissions,
  mode,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  roleFieldPermissions: FieldPermission[];
  recordLevelPermissionFieldPermissions: FieldPermission[];
  mode: SettingsRoleFieldsSelectMode;
}): SettingsRoleFieldsSelectState => {
  const fieldMetadataItems =
    getUserFacingFieldMetadataItemsSortedByLabel(objectMetadataItem);
  const allowedFieldIds: string[] = [];
  const lockedReasonByFieldId: Record<string, MessageDescriptor> = {};

  for (const field of fieldMetadataItems) {
    const roleWideLockedReason = getRoleWideLockedReason({
      roleFieldPermission: roleFieldPermissions.find(
        ({ fieldMetadataId }) => fieldMetadataId === field.id,
      ),
      mode,
    });

    if (isDefined(roleWideLockedReason)) {
      lockedReasonByFieldId[field.id] = roleWideLockedReason;
      continue;
    }

    const fieldPermission = recordLevelPermissionFieldPermissions.find(
      ({ fieldMetadataId }) => fieldMetadataId === field.id,
    );

    if (isFieldAllowedByFieldPermission({ fieldPermission, mode })) {
      allowedFieldIds.push(field.id);
    }

    const lockedReason = getLockedReason({ field, fieldPermission, mode });

    if (isDefined(lockedReason)) {
      lockedReasonByFieldId[field.id] = lockedReason;
    }
  }

  return { fieldMetadataItems, allowedFieldIds, lockedReasonByFieldId };
};
