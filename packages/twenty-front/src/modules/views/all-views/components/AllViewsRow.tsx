import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { findById, isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconGripVertical,
  IconHeart,
  IconHeartOff,
  IconPencil,
  IconTrash,
} from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { v7 } from 'uuid';

import { ApplicationStackIcon } from '@/applications/components/ApplicationStackIcon';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useCreateManyNavigationMenuItems } from '@/navigation-menu-item/common/hooks/useCreateManyNavigationMenuItems';
import { useDeleteManyNavigationMenuItems } from '@/navigation-menu-item/common/hooks/useDeleteManyNavigationMenuItems';
import { getNextUserFavoritePosition } from '@/navigation-menu-item/common/utils/getNextUserFavoritePosition';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { MenuItemWithOptionDropdown } from '@/ui/navigation/menu-item/components/MenuItemWithOptionDropdown';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { useGetViewKind } from '@/views/hooks/useGetViewKind';
import { type View } from '@/views/types/View';

const StyledRow = styled.div`
  width: 100%;

  & [data-grip-icon] {
    display: none;
  }

  &[data-draggable='true']:hover [data-grip-icon] {
    display: flex;
  }

  &[data-draggable='true']:hover [data-view-icon] {
    display: none;
  }
`;

const StyledIcon = styled.span`
  display: flex;
`;

const StyledText = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  min-width: 0;
  width: 100%;
`;

const StyledName = styled.span`
  min-width: 0;
  overflow: hidden;
`;

const StyledApplicationName = styled.span`
  color: ${themeCssVariables.font.color.light};
  flex-shrink: 0;
`;

type AllViewsRowProps = {
  view: View;
  isCurrentView: boolean;
  isLastView: boolean;
  isDraggable: boolean;
  onSelect: (viewId: string) => void;
  onEdit: (viewId: string) => void;
  onDelete: (viewId: string) => void;
};

export const AllViewsRow = ({
  view,
  isCurrentView,
  isLastView,
  isDraggable,
  onSelect,
  onEdit,
  onDelete,
}: AllViewsRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { getViewKind } = useGetViewKind();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { createManyNavigationMenuItems } = useCreateManyNavigationMenuItems();
  const { deleteManyNavigationMenuItems } = useDeleteManyNavigationMenuItems();
  const { navigationMenuItems, currentUserWorkspaceId } =
    useNavigationMenuItemsData();

  const { canEdit, canDelete } = getViewCapabilities(view);
  const applicationName =
    getViewKind(view) === 'app'
      ? currentWorkspace?.installedApplications.find(
          findById(view.applicationId ?? ''),
        )?.name
      : undefined;

  const favorite = navigationMenuItems.find(
    ({ viewId, userWorkspaceId }) =>
      viewId === view.id && userWorkspaceId === currentUserWorkspaceId,
  );

  const handleToggleFavorite = () => {
    if (isDefined(favorite)) {
      deleteManyNavigationMenuItems([favorite.id]);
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

  return (
    <StyledRow data-draggable={isDraggable}>
      <MenuItemWithOptionDropdown
        text={
          <StyledText>
            <StyledName>
              <OverflowingTextWithTooltip text={view.name} />
            </StyledName>
            {isDefined(applicationName) && (
              <StyledApplicationName>{applicationName}</StyledApplicationName>
            )}
          </StyledText>
        }
        LeftComponent={
          <>
            <StyledIcon data-view-icon>
              <ApplicationStackIcon
                Icon={getIcon(view.icon)}
                applicationId={view.applicationId}
              />
            </StyledIcon>
            <StyledIcon data-grip-icon>
              <IconGripVertical size={theme.icon.size.md} />
            </StyledIcon>
          </>
        }
        onClick={() => onSelect(view.id)}
        dropdownAlign="start"
        dropdownId={`all-views-row-${view.id}`}
        selected={isCurrentView}
        dropdownContent={
          <Dropdown.Section>
            <Dropdown.ActionItem
              startIcon={isDefined(favorite) ? <IconHeartOff /> : <IconHeart />}
              onClick={handleToggleFavorite}
            >
              {isDefined(favorite)
                ? t`Remove from favorites`
                : t`Add to favorites`}
            </Dropdown.ActionItem>
            {canEdit && (
              <Dropdown.ActionItem
                startIcon={<IconPencil />}
                onClick={() => onEdit(view.id)}
              >
                {t`Edit view`}
              </Dropdown.ActionItem>
            )}
            {canDelete && !isLastView && (
              <Dropdown.ActionItem
                startIcon={<IconTrash />}
                color="danger"
                onClick={() => onDelete(view.id)}
              >
                {t`Delete view`}
              </Dropdown.ActionItem>
            )}
          </Dropdown.Section>
        }
      />
    </StyledRow>
  );
};
