import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanCustomizeLayout = () => {
  const canUpdateNavigation = useHasPermissionFlag(
    PermissionFlagType.NAVIGATION_UPDATE,
  );
  const canUpdateRecordLayouts = useHasPermissionFlag(
    PermissionFlagType.RECORD_LAYOUT_UPDATE,
  );

  return canUpdateNavigation || canUpdateRecordLayouts;
};
