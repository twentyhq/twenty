import { useCallback } from 'react';
import { findById } from 'twenty-shared/utils';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetViewKind } from '@/views/hooks/useGetViewKind';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { type View } from '@/views/types/View';
import { getViewCapabilities as computeViewCapabilities } from '@/views/utils/getViewCapabilities';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useGetViewCapabilities = () => {
  const persistedViews = useAtomStateValue(persistedViewsSelector);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const hasViewsPermission = useHasPermissionFlag(PermissionFlagType.VIEWS);
  const hasLayoutsPermission = useHasPermissionFlag(PermissionFlagType.LAYOUTS);
  const { getViewKind } = useGetViewKind();

  const userWorkspaceId = currentWorkspaceMember?.userWorkspaceId ?? undefined;

  const getViewCapabilities = useCallback(
    (
      view: Pick<
        View,
        | 'id'
        | 'key'
        | 'isPrivate'
        | 'applicationId'
        | 'createdByUserWorkspaceId'
      >,
    ) =>
      computeViewCapabilities({
        view,
        // An unsaved visibility change does not move the view to the other surface
        kind: getViewKind(persistedViews.find(findById(view.id)) ?? view),
        userWorkspaceId,
        hasViewsPermission,
        hasLayoutsPermission,
        isLayoutCustomizationModeEnabled,
      }),
    [
      getViewKind,
      hasLayoutsPermission,
      hasViewsPermission,
      isLayoutCustomizationModeEnabled,
      persistedViews,
      userWorkspaceId,
    ],
  );

  return { getViewCapabilities };
};
