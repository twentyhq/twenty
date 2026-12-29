import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { type OAuthClientRecordsLimitFieldsFragment } from '~/generated-metadata/graphql';

// Without a limit, the client does whatever its member can
export const getOAuthClientRecordOperations = (
  recordsLimit:
    | Pick<
        OAuthClientRecordsLimitFieldsFragment,
        SettingsRoleObjectPermissionKey
      >
    | null
    | undefined,
): SettingsRoleObjectPermissionKey[] =>
  SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) => recordsLimit?.[operation] ?? true,
  );
