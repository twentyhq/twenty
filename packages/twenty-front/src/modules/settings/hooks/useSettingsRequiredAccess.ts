import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { hasSettingsRequiredAccess } from '@/settings/utils/hasSettingsRequiredAccess';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useSettingsRequiredAccess = () => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);

  const hasRequiredAccess = (tab: SettingsTabDefinition) =>
    hasSettingsRequiredAccess({
      requiredAccess: tab.requiredAccess,
      permissionFlagMap,
    });

  return { hasRequiredAccess };
};
