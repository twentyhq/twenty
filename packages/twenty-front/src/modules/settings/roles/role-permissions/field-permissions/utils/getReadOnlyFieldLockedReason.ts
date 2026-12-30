import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type FieldRestrictionsManifest } from 'twenty-shared/application';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { isFieldAllowed } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowed';
import { isAlwaysVisibleField } from '@/settings/roles/role-permissions/field-permissions/utils/isAlwaysVisibleField';

export const getReadOnlyFieldLockedReason = ({
  field,
  fieldRestrictions,
  mode,
}: {
  field: Pick<
    FieldMetadataItem,
    'isUIEditable' | 'name' | 'isSystem' | 'universalIdentifier'
  >;
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined => {
  if (field.isUIEditable ?? true) {
    return undefined;
  }

  if (mode === 'update') {
    return msg`Can't be edited`;
  }

  return !isFieldAllowed({
    fieldRestrictions,
    fieldUniversalIdentifier: field.universalIdentifier,
    mode: 'read',
  }) || !isAlwaysVisibleField(field)
    ? undefined
    : msg`Always visible`;
};
