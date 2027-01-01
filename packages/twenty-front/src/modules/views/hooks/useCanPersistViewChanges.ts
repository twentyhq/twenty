import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { isViewActionPermitted } from '@/views/utils/isViewActionPermitted';
import { isDefined } from 'twenty-shared/utils';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanPersistViewChanges = () => {
  const { currentView } = useGetCurrentViewOnly();
  const canUpdateViews = useHasPermissionFlag(PermissionFlagType.VIEW_UPDATE);

  return {
    canPersistChanges:
      isDefined(currentView) &&
      isViewActionPermitted({
        view: currentView,
        action: 'canUpdate',
        isPermittedOnWorkspaceViews: canUpdateViews,
      }),
  };
};
