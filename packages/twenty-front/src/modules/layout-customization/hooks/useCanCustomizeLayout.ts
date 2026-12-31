import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';

// The customization mode edits the navigation and the record pages, and saves them together
export const useCanCustomizeLayout = () => {
  const canUpdateNavigation = useHasPermissionFlag(
    PermissionFlagType.NAVIGATION_UPDATE,
  );
  const canUpdateRecordLayouts = useHasPermissionFlag(
    PermissionFlagType.RECORD_LAYOUT_UPDATE,
  );

  return canUpdateNavigation && canUpdateRecordLayouts;
};
