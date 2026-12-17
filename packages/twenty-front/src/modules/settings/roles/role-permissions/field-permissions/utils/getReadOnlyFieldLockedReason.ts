import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { isAlwaysVisibleField } from '@/settings/roles/role-permissions/field-permissions/utils/isAlwaysVisibleField';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const getReadOnlyFieldLockedReason = ({
  field,
  fieldPermission,
  mode,
}: {
  field: Pick<
    FieldMetadataItem,
    'isUIEditable' | 'name' | 'isSystem' | 'universalIdentifier'
  >;
  fieldPermission: FieldPermission | undefined;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined => {
  if (field.isUIEditable ?? true) {
    return undefined;
  }

  if (mode === 'update') {
    return msg`Can't be edited`;
  }

  return fieldPermission?.canReadFieldValue === false ||
    !isAlwaysVisibleField(field)
    ? undefined
    : msg`Always visible`;
};
