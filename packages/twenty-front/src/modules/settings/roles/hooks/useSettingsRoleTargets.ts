import { settingsNewRoleTargetsFamilyState } from '@/settings/roles/states/settingsNewRoleTargetsFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type RoleTargets } from '@/settings/roles/types/RoleWithPartialMembers';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useSettingsRoleTargets = (roleId: string): RoleTargets => {
  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );
  const settingsNewRoleTargets = useAtomFamilyStateValue(
    settingsNewRoleTargetsFamilyState,
    roleId,
  );

  return settingsPersistedRole ?? settingsNewRoleTargets;
};
