import { hasNavigationMenuBuiltInSectionFeatureFlags } from '@/navigation-menu-item/common/utils/hasNavigationMenuBuiltInSectionFeatureFlags';
import { isNavigationMenuBuiltInSectionAvailable } from '@/navigation-menu-item/common/utils/isNavigationMenuBuiltInSectionAvailable';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useWorkspaceFeatureFlagsMap } from '@/workspace/hooks/useWorkspaceFeatureFlagsMap';

export const useNavigationMenuBuiltInSectionAvailability = () => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const featureFlagsMap = useWorkspaceFeatureFlagsMap();

  const isBuiltInSectionAvailable = (
    builtInSectionKey: string | null | undefined,
  ) =>
    isNavigationMenuBuiltInSectionAvailable({
      builtInSectionKey,
      featureFlagsMap,
      permissionFlagMap,
    });

  const hasBuiltInSectionFeatureFlags = (
    builtInSectionKey: string | null | undefined,
  ) =>
    hasNavigationMenuBuiltInSectionFeatureFlags({
      builtInSectionKey,
      featureFlagsMap,
    });

  return { isBuiltInSectionAvailable, hasBuiltInSectionFeatureFlags };
};
