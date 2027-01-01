import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { getReadOnlyFieldLockedReason } from '@/settings/roles/role-permissions/field-permissions/utils/getReadOnlyFieldLockedReason';
import { getUserFacingFieldMetadataItemsSortedByLabel } from '@/settings/roles/role-permissions/field-permissions/utils/getUserFacingFieldMetadataItemsSortedByLabel';
import { isFieldAllowed } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowed';
import { type FieldRestrictionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

const getLockedReason = ({
  field,
  fieldRestrictions,
  mode,
  isAlwaysVisibleLabelIdentifier,
}: {
  field: Pick<
    FieldMetadataItem,
    'id' | 'isUIEditable' | 'name' | 'isSystem' | 'universalIdentifier'
  >;
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  mode: SettingsRoleFieldsSelectMode;
  isAlwaysVisibleLabelIdentifier: boolean;
}): MessageDescriptor | undefined => {
  const readOnlyFieldLockedReason = getReadOnlyFieldLockedReason({
    field,
    fieldRestrictions,
    mode,
  });

  if (isDefined(readOnlyFieldLockedReason)) {
    return readOnlyFieldLockedReason;
  }

  if (isAlwaysVisibleLabelIdentifier) {
    return msg`Always visible`;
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

export const getObjectFieldsSelectState = ({
  objectMetadataItem,
  fieldRestrictions,
  mode,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'fields' | 'labelIdentifierFieldMetadataId'
  >;
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): SettingsRoleFieldsSelectState => {
  const fieldMetadataItems =
    getUserFacingFieldMetadataItemsSortedByLabel(objectMetadataItem);
  const allowedFieldIds: string[] = [];
  const lockedReasonByFieldId: Record<string, MessageDescriptor> = {};

  for (const field of fieldMetadataItems) {
    const isAlwaysVisibleLabelIdentifier =
      mode === 'read' &&
      field.id === objectMetadataItem.labelIdentifierFieldMetadataId;

    if (
      isAlwaysVisibleLabelIdentifier ||
      isFieldAllowed({
        fieldRestrictions,
        fieldUniversalIdentifier: field.universalIdentifier,
        mode,
      })
    ) {
      allowedFieldIds.push(field.id);
    }

    const lockedReason = getLockedReason({
      field,
      fieldRestrictions,
      mode,
      isAlwaysVisibleLabelIdentifier,
    });

    if (isDefined(lockedReason)) {
      lockedReasonByFieldId[field.id] = lockedReason;
    }
  }

  return { fieldMetadataItems, allowedFieldIds, lockedReasonByFieldId };
};
