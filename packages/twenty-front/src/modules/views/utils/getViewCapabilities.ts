import { type View } from '@/views/types/View';
import { ViewKey } from '@/views/types/ViewKey';

export type ViewCapabilities = {
  canEdit: boolean;
  canDelete: boolean;
  editSurface: 'sidePanel' | 'layoutCustomization';
};

export const getViewCapabilities = ({
  view,
  hasViewsPermission,
  hasLayoutsPermission,
  isLayoutCustomizationModeEnabled,
}: {
  view: Pick<View, 'key' | 'isPrivate'>;
  hasViewsPermission: boolean;
  hasLayoutsPermission: boolean;
  isLayoutCustomizationModeEnabled: boolean;
}): ViewCapabilities => {
  const canEdit = view.isPrivate || hasViewsPermission;
  const editSurface =
    view.isPrivate || !hasLayoutsPermission
      ? 'sidePanel'
      : 'layoutCustomization';

  return {
    canEdit,
    canDelete:
      canEdit &&
      view.key !== ViewKey.INDEX &&
      (editSurface === 'sidePanel' || isLayoutCustomizationModeEnabled),
    editSurface,
  };
};
