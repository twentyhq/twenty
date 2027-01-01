import { type FieldRestrictionsManifest } from 'twenty-shared/application';

import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';

// Removing read also removes edit, and giving read back leaves edit as it is
export const getNextFieldRestriction = ({
  fieldRestrictions: { unreadableFields = [], uneditableFields = [] } = {},
  fieldUniversalIdentifier,
  mode,
  isAllowed,
}: {
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  fieldUniversalIdentifier: string;
  mode: SettingsRoleFieldsSelectMode;
  isAllowed: boolean;
}) => ({
  isUnreadable:
    mode === 'read'
      ? !isAllowed
      : unreadableFields.includes(fieldUniversalIdentifier),
  isUneditable:
    mode === 'read' && isAllowed
      ? uneditableFields.includes(fieldUniversalIdentifier)
      : !isAllowed,
});
