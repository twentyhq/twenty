import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type FieldRestrictionsManifest } from 'twenty-shared/application';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { isAlwaysVisibleField } from '@/settings/roles/role-permissions/field-permissions/utils/isAlwaysVisibleField';
import { isFieldAllowed } from '@/settings/roles/role-permissions/field-permissions/utils/isFieldAllowed';

export const getFieldLockedReason = ({
  field,
  fieldRestrictions,
  mode,
  isAlwaysAllowed,
}: {
  field: Pick<
    FieldMetadataItem,
    'isUIEditable' | 'name' | 'isSystem' | 'universalIdentifier'
  >;
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  mode: SettingsRoleFieldsSelectMode;
  isAlwaysAllowed: boolean;
}): MessageDescriptor | undefined => {
  const isReadOnly = !(field.isUIEditable ?? true);
  const isReadable = isFieldAllowed({
    fieldRestrictions,
    fieldUniversalIdentifier: field.universalIdentifier,
    mode: 'read',
  });

  if (mode === 'update') {
    if (isReadOnly) {
      return msg`Can't be edited`;
    }

    if (isAlwaysAllowed) {
      return msg`Always editable`;
    }

    return isReadable ? undefined : msg`Can't be seen`;
  }

  return isAlwaysAllowed ||
    (isReadOnly && isReadable && isAlwaysVisibleField(field))
    ? msg`Always visible`
    : undefined;
};
