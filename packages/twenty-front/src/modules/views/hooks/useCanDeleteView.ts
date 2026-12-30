import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { type View } from '@/views/types/View';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanDeleteView = (view: Pick<View, 'isPrivate'> | undefined) => {
  const canDeleteViews = useHasPermissionFlag(PermissionFlagType.VIEW_DELETE);

  // Private views are always the member's own, filtered by the server
  return canDeleteViews || view?.isPrivate === true;
};
