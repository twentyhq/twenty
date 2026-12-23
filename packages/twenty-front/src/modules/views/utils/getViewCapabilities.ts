import { type View } from '@/views/types/View';
import { type ViewKind } from '@/views/types/ViewKind';
import { ViewKey } from '@/views/types/ViewKey';

export type ViewCapabilities = {
  canEdit: boolean;
  canDelete: boolean;
  canReorder: boolean;
  canChangeVisibility: boolean;
  editSurface: 'sidePanel' | 'layoutCustomization';
};

export const getViewCapabilities = ({
  view,
  kind,
  userWorkspaceId,
  hasViewsPermission,
  hasLayoutsPermission,
  isLayoutCustomizationModeEnabled,
}: {
  view: Pick<View, 'key' | 'createdByUserWorkspaceId'>;
  kind: ViewKind;
  userWorkspaceId: string | undefined;
  hasViewsPermission: boolean;
  hasLayoutsPermission: boolean;
  isLayoutCustomizationModeEnabled: boolean;
}): ViewCapabilities => {
  const isPrivate = kind === 'private';
  const isIndexView = view.key === ViewKey.INDEX;
  const canEdit = isPrivate || hasViewsPermission;
  const editSurface =
    isPrivate || !hasLayoutsPermission ? 'sidePanel' : 'layoutCustomization';

  return {
    canEdit,
    canDelete:
      canEdit &&
      !isIndexView &&
      (editSurface === 'sidePanel' || isLayoutCustomizationModeEnabled),
    canReorder: hasViewsPermission && hasLayoutsPermission,
    canChangeVisibility:
      canEdit &&
      !isIndexView &&
      kind === 'workspace' &&
      view.createdByUserWorkspaceId === userWorkspaceId,
    editSurface,
  };
};
