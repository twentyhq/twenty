import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { getReadOnlyFieldLockedReason } from '@/settings/roles/role-permissions/field-permissions/utils/getReadOnlyFieldLockedReason';
import { getUserFacingFieldMetadataItemsSortedByLabel } from '@/settings/roles/role-permissions/field-permissions/utils/getUserFacingFieldMetadataItemsSortedByLabel';
import { isFieldAllowedByFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowedByFieldPermission';
import { type FieldPermission } from '~/generated-metadata/graphql';

const getLockedReason = ({
  field,
  fieldPermission,
  mode,
  labelIdentifierFieldMetadataId,
}: {
  field: Pick<FieldMetadataItem, 'id' | 'isUIEditable'>;
  fieldPermission: FieldPermission | undefined;
  mode: SettingsRoleFieldsSelectMode;
  labelIdentifierFieldMetadataId: string | null | undefined;
}): MessageDescriptor | undefined => {
  const hasReadRestriction = fieldPermission?.canReadFieldValue === false;

  if (!(field.isUIEditable ?? true)) {
    return getReadOnlyFieldLockedReason({ field, fieldPermission, mode });
  }

  if (mode === 'read' && field.id === labelIdentifierFieldMetadataId) {
    return msg`Always visible`;
  }

  if (mode === 'update' && hasReadRestriction) {
    return msg`Can't be seen`;
  }

  return undefined;
};

export const getObjectFieldsSelectState = ({
  objectMetadataItem,
  fieldPermissions,
  mode,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'fields' | 'labelIdentifierFieldMetadataId'
  >;
  fieldPermissions: FieldPermission[];
  mode: SettingsRoleFieldsSelectMode;
}): SettingsRoleFieldsSelectState => {
  const fieldMetadataItems =
    getUserFacingFieldMetadataItemsSortedByLabel(objectMetadataItem);
  const allowedFieldIds: string[] = [];
  const lockedReasonByFieldId: Record<string, MessageDescriptor> = {};

  for (const field of fieldMetadataItems) {
    const fieldPermission = fieldPermissions.find(
      ({ fieldMetadataId }) => fieldMetadataId === field.id,
    );

    const isAlwaysVisibleLabelIdentifier =
      mode === 'read' &&
      field.id === objectMetadataItem.labelIdentifierFieldMetadataId;

    if (
      isAlwaysVisibleLabelIdentifier ||
      isFieldAllowedByFieldPermission({ fieldPermission, mode })
    ) {
      allowedFieldIds.push(field.id);
    }

    const lockedReason = getLockedReason({
      field,
      fieldPermission,
      mode,
      labelIdentifierFieldMetadataId:
        objectMetadataItem.labelIdentifierFieldMetadataId,
    });

    if (lockedReason !== undefined) {
      lockedReasonByFieldId[field.id] = lockedReason;
    }
  }

  return { fieldMetadataItems, allowedFieldIds, lockedReasonByFieldId };
};
