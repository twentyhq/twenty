import { type MessageDescriptor } from '@lingui/core';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { getFieldLockedReason } from '@/settings/roles/role-permissions/field-permissions/utils/getFieldLockedReason';
import { getUserFacingFieldMetadataItemsSortedByLabel } from '@/settings/roles/role-permissions/field-permissions/utils/getUserFacingFieldMetadataItemsSortedByLabel';
import { isFieldAllowed } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowed';
import { type FieldRestrictionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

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

    const lockedReason = getFieldLockedReason({
      field,
      fieldRestrictions,
      mode,
      isAlwaysAllowed: isAlwaysVisibleLabelIdentifier,
    });

    if (isDefined(lockedReason)) {
      lockedReasonByFieldId[field.id] = lockedReason;
    }
  }

  return { fieldMetadataItems, allowedFieldIds, lockedReasonByFieldId };
};
