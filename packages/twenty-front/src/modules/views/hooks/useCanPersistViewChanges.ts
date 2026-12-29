import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanPersistViewChanges = () => {
  const { currentView } = useGetCurrentViewOnly();
  const canUpdateViews = useHasPermissionFlag(PermissionFlagType.VIEW_UPDATE);

  if (!currentView) {
    return { canPersistChanges: false };
  }

  if (canUpdateViews) {
    return { canPersistChanges: true };
  }

  // Members who cannot update views can only persist unlisted views
  // (which are always their own, filtered by backend)
  const canPersistChanges = currentView.isPrivate;

  return { canPersistChanges };
};
