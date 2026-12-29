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

  // The server only returns a member's own private views
  return { canPersistChanges: currentView.isPrivate };
};
