import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';

export const getReadOnlyFieldLockedReason = ({
  field,
  mode,
}: {
  field: Pick<FieldMetadataItem, 'isUIEditable'>;
  mode: SettingsRoleFieldsSelectMode;
}): MessageDescriptor | undefined =>
  mode === 'update' && !(field.isUIEditable ?? true)
    ? msg`Can't be edited`
    : undefined;
