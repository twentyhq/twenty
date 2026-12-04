import { isDefined } from 'twenty-shared/utils';

import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useHasSettingsRequiredAccess = () => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);

  return ({ requiredAccess }: Pick<SettingsTabDefinition, 'requiredAccess'>) =>
    !isDefined(requiredAccess) ||
    permissionFlagMap[requiredAccess.permissionFlag];
};
