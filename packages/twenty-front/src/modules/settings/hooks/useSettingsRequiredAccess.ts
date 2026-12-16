import { currentUserState } from '@/auth/states/currentUserState';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { hasSettingsRequiredAccess } from '@/settings/utils/hasSettingsRequiredAccess';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useSettingsRequiredAccess = () => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const currentUser = useAtomStateValue(currentUserState);

  const hasRequiredAccess = (
    tabOrSection: SettingsTabDefinition | SettingsSectionDefinition,
  ) =>
    hasSettingsRequiredAccess({
      requiredAccess: tabOrSection.requiredAccess,
      permissionFlagMap,
      currentUser,
    });

  return { hasRequiredAccess };
};
