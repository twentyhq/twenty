import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { type View } from '@/views/types/View';
import { isViewActionPermitted } from '@/views/utils/isViewActionPermitted';
import { isDefined } from 'twenty-shared/utils';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanDeleteView = (
  view: Pick<View, 'isPrivate' | 'callerPermissions'> | undefined,
) => {
  const canDeleteViews = useHasPermissionFlag(PermissionFlagType.VIEW_DELETE);

  return isDefined(view)
    ? isViewActionPermitted({
        view,
        action: 'canDelete',
        isPermittedOnWorkspaceViews: canDeleteViews,
      })
    : canDeleteViews;
};
