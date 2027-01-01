import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type PermissionFlagType } from '~/generated-metadata/graphql';

export const useHasAnyPermissionFlag = (
  permissionFlags: PermissionFlagType[],
) => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);

  return permissionFlags.some(
    (permissionFlag) => permissionFlagMap[permissionFlag],
  );
};
