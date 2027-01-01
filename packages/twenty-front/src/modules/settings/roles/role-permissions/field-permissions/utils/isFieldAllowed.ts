import { type FieldRestrictionsManifest } from 'twenty-shared/application';

import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';

export const isFieldAllowed = ({
  fieldRestrictions: { unreadableFields = [], uneditableFields = [] } = {},
  fieldUniversalIdentifier,
  mode,
}: {
  fieldRestrictions: FieldRestrictionsManifest | undefined;
  fieldUniversalIdentifier: string;
  mode: SettingsRoleFieldsSelectMode;
}): boolean =>
  !unreadableFields.includes(fieldUniversalIdentifier) &&
  (mode === 'read' || !uneditableFields.includes(fieldUniversalIdentifier));
