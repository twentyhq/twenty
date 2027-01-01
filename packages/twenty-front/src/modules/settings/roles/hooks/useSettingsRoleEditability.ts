import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

// A role that is not saved yet belongs to the person creating it
export const useSettingsRoleEditability = (roleId: string) => {
  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  return {
    isRoleEditable: settingsPersistedRole?.isEditable ?? true,
    // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
    areRecordPermissionsEditable:
      settingsPersistedRole?.areRecordPermissionsEditable ?? true,
  };
};
