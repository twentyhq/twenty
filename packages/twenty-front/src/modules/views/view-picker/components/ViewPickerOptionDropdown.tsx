import { Dropdown } from 'twenty-ui/components/navigation';
import { ApplicationStackIcon } from '@/applications/components/ApplicationStackIcon';
import { useCreateManyNavigationMenuItems } from '@/navigation-menu-item/common/hooks/useCreateManyNavigationMenuItems';
import { useDeleteManyNavigationMenuItems } from '@/navigation-menu-item/common/hooks/useDeleteManyNavigationMenuItems';
import { getNextUserFavoritePosition } from '@/navigation-menu-item/common/utils/getNextUserFavoritePosition';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { MenuItemWithOptionDropdown } from '@/ui/navigation/menu-item/components/MenuItemWithOptionDropdown';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useCanDeleteView } from '@/views/hooks/useCanDeleteView';
import { useCanShareView } from '@/views/sharing/hooks/useCanShareView';
import { useOpenShareItemSidePanel } from '@/side-panel/hooks/useOpenShareItemSidePanel';
import { type View } from '@/views/types/View';
import { isViewActionPermitted } from '@/views/utils/isViewActionPermitted';
import { useDestroyViewFromCurrentState } from '@/views/view-picker/hooks/useDestroyViewFromCurrentState';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
import { useLingui } from '@lingui/react/macro';
import { NavigationMenuItemType, SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';
import {
  IconHeart,
  IconHeartOff,
  IconLock,
  IconPencil,
  IconShare,
  IconTrash,
} from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type ViewPickerOptionDropdownProps = {
  isIndexView: boolean;
  isLastView: boolean;
  view: Pick<
    View,
    'id' | 'name' | 'icon' | 'isPrivate' | 'callerPermissions' | 'applicationId'
  >;
  onEdit: (event: React.MouseEvent<HTMLElement>, viewId: string) => void;
  handleViewSelect: (viewId: string) => void;
  isCurrentView: boolean;
};
export const ViewPickerOptionDropdown = ({
  isIndexView,
  isLastView,
  onEdit,
  view,
  handleViewSelect,
  isCurrentView,
}: ViewPickerOptionDropdownProps) => {
  const dropdownId = `view-picker-options-${view.id}`;

  const { t } = useLingui();
  const { getIcon } = useIcons();
  const { destroyViewFromCurrentState } = useDestroyViewFromCurrentState();
  const setViewPickerReferenceViewId = useSetAtomComponentState(
    viewPickerReferenceViewIdComponentState,
  );
  const canUpdateViews = useHasPermissionFlag(PermissionFlagType.VIEW_UPDATE);
  const canDeleteView = useCanDeleteView(view);
  const canShareView = useCanShareView(view);
  const { openShareItemSidePanel } = useOpenShareItemSidePanel(
    SidePanelPages.ShareView,
  );

  const { createManyNavigationMenuItems } = useCreateManyNavigationMenuItems();
  const { navigationMenuItems, currentUserWorkspaceId } =
    useNavigationMenuItemsData();

  const { deleteManyNavigationMenuItems } = useDeleteManyNavigationMenuItems();

  const canEditView = isViewActionPermitted({
    view,
    action: 'canUpdate',
    isPermittedOnWorkspaceViews: canUpdateViews,
  });

  const currentNavigationMenuItem = navigationMenuItems.find(
    (item) =>
      item.viewId === view.id &&
      item.userWorkspaceId === currentUserWorkspaceId,
  );
  const isFavorite = isDefined(currentNavigationMenuItem);

  const handleDelete = () => {
    setViewPickerReferenceViewId(view.id);
    destroyViewFromCurrentState();
  };

  const handleToggleFavorite = () => {
    if (isFavorite) {
      deleteManyNavigationMenuItems([currentNavigationMenuItem.id]);
      return;
    }

    createManyNavigationMenuItems([
      {
        id: v7(),
        type: NavigationMenuItemType.VIEW,
        viewId: view.id,
        userWorkspaceId: currentUserWorkspaceId,
        position: getNextUserFavoritePosition(navigationMenuItems),
      },
    ]);
  };

  const getVisibilityIcon = () => {
    if (isIndexView) {
      return IconLock;
    }

    return null;
  };

  const shouldShowIconAlways = isIndexView;

  return (
    <>
      <MenuItemWithOptionDropdown
        text={view.name}
        LeftComponent={
          <ApplicationStackIcon
            Icon={getIcon(view.icon)}
            applicationId={view.applicationId}
          />
        }
        onClick={() => handleViewSelect(view.id)}
        isIconDisplayedOnHoverOnly={!shouldShowIconAlways}
        RightIcon={getVisibilityIcon()}
        dropdownAlign="start"
        dropdownId={dropdownId}
        selected={isCurrentView}
        dropdownContent={
          <Dropdown.Section>
            <Dropdown.ActionItem
              startIcon={isFavorite ? <IconHeartOff /> : <IconHeart />}
              onClick={handleToggleFavorite}
            >
              {isFavorite ? t`Remove Favorite` : t`Add to Favorite`}
            </Dropdown.ActionItem>
            {!isIndexView && canEditView && (
              <Dropdown.ActionItem
                startIcon={<IconPencil />}
                onClick={(event) => {
                  onEdit(event, view.id);
                }}
              >{t`Edit`}</Dropdown.ActionItem>
            )}
            {canShareView && (
              <Dropdown.ActionItem
                startIcon={<IconShare />}
                onClick={() => openShareItemSidePanel(view.id)}
              >{t`Share`}</Dropdown.ActionItem>
            )}
            {!isIndexView && !isLastView && canDeleteView && (
              <Dropdown.ActionItem
                startIcon={<IconTrash />}
                onClick={handleDelete}
                color="danger"
              >{t`Delete`}</Dropdown.ActionItem>
            )}
          </Dropdown.Section>
        }
      />
    </>
  );
};
