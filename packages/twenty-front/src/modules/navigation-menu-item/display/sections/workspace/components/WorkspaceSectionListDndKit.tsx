import { isDefined } from 'twenty-shared/utils';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import {
  FOLDER_HEADER_SLOT_COLLISION_PRIORITY,
  NavigationMenuItemDroppableSlot,
} from '@/navigation-menu-item/display/dnd/components/NavigationMenuItemDroppableSlot';
import { NavigationMenuItemSortableItem } from '@/navigation-menu-item/display/dnd/components/NavigationMenuItemSortableItem';
import { useIsDropDisabledForSection } from '@/navigation-menu-item/display/dnd/hooks/useIsDropDisabledForSection';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { useContext } from 'react';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

import { NavigationMenuItemDragContext } from '@/navigation-menu-item/common/contexts/NavigationMenuItemDragContext';
import { getNavigationMenuItemListDroppableId } from '@/navigation-menu-item/common/utils/getNavigationMenuItemListDroppableId';
import { NavigationMenuItemDisplay } from '@/navigation-menu-item/display/components/NavigationMenuItemDisplay';
import { NavigationMenuItemOrphanDropTarget } from '@/navigation-menu-item/display/sections/components/NavigationMenuItemOrphanDropTarget';
import type { NavigationMenuItemSectionListDndKitProps } from '@/navigation-menu-item/display/sections/types/NavigationMenuItemSectionListDndKitProps';
import { NavigationMenuSectionRowEntrance } from '@/navigation-menu-item/edit/components/NavigationMenuSectionRowEntrance';
import { WorkspaceSectionAddMenuItemButton } from '@/navigation-menu-item/edit/components/WorkspaceSectionAddMenuItemButton';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';

type WorkspaceSectionListDndKitProps =
  NavigationMenuItemSectionListDndKitProps & {
    hasAddItemRow?: boolean;
  };

const StyledList = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledListItemRow = styled.div<{ topSpacing: string }>`
  display: flex;
  flex-direction: column;
  padding-top: ${({ topSpacing }) => topSpacing};
`;

export const WorkspaceSectionListDndKit = ({
  containerId,
  filteredItems,
  getEditModeProps,
  folderChildrenById,
  onNavigationMenuItemClick,
  onActiveObjectMetadataItemClick,
  renderSection,
  hasAddItemRow = true,
}: WorkspaceSectionListDndKitProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const workspaceDropDisabled = useIsDropDisabledForSection(true);
  const { isDragging } = useContext(NavigationMenuItemDragContext);
  const folderCount = filteredItems.filter(
    (item) => item.type === NavigationMenuItemType.FOLDER,
  ).length;
  const isAddMenuItemButtonVisible =
    isLayoutCustomizationModeEnabled && hasAddItemRow;
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const orphanAppendDndIndex = filteredItems.length;
  const listDroppableId = getNavigationMenuItemListDroppableId({
    parentId: containerId,
    navigationMenuItemSection: 'workspace',
  });
  const isRenderedAsSection = (item: NavigationMenuItem) =>
    item.type === NavigationMenuItemType.SECTION && isDefined(renderSection);

  const renderListEntry = ({
    item,
    index,
  }: {
    item: NavigationMenuItem;
    index: number;
  }) => {
    if (isRenderedAsSection(item)) {
      return renderSection?.(item);
    }

    return (
      <NavigationMenuItemDisplay
        item={item}
        editModeProps={getEditModeProps(item)}
        isDragging={isDragging}
        folderChildrenById={folderChildrenById}
        folderCount={folderCount}
        onNavigationMenuItemClick={onNavigationMenuItemClick}
        onActiveObjectMetadataItemClick={onActiveObjectMetadataItemClick}
        orphanIndex={index}
      />
    );
  };

  const getRowTopSpacing = (index: number) => {
    if (index === 0) {
      return isRenderedAsSection(filteredItems[index])
        ? '0'
        : themeCssVariables.betweenSiblingsGap;
    }

    if (isRenderedAsSection(filteredItems[index])) {
      return themeCssVariables.spacing[3];
    }

    return isRenderedAsSection(filteredItems[index - 1])
      ? `calc(${themeCssVariables.spacing[3]} + ${themeCssVariables.betweenSiblingsGap})`
      : themeCssVariables.betweenSiblingsGap;
  };

  return (
    <StyledList>
      {filteredItems.map((item, index) => {
        const row = (
          <StyledListItemRow key={item.id} topSpacing={getRowTopSpacing(index)}>
            <NavigationMenuItemOrphanDropTarget
              index={index}
              compact
              droppableId={listDroppableId}
              parentId={containerId ?? null}
            />
            <NavigationMenuItemSortableItem
              id={item.id}
              index={index}
              group={listDroppableId}
              disabled={
                !isLayoutCustomizationModeEnabled || workspaceDropDisabled
              }
            >
              {renderListEntry({ item, index })}
            </NavigationMenuItemSortableItem>
          </StyledListItemRow>
        );

        return isRenderedAsSection(item) ? (
          <NavigationMenuSectionRowEntrance key={item.id} sectionId={item.id}>
            {row}
          </NavigationMenuSectionRowEntrance>
        ) : (
          row
        );
      })}
      <StyledListItemRow topSpacing={themeCssVariables.betweenSiblingsGap}>
        <NavigationMenuItemDroppableSlot
          droppableId={listDroppableId}
          index={orphanAppendDndIndex}
          disabled={workspaceDropDisabled}
          collisionPriority={FOLDER_HEADER_SLOT_COLLISION_PRIORITY}
        >
          <NavigationMenuItemOrphanDropTarget
            index={orphanAppendDndIndex}
            compact
            highlightPosition="top"
            droppableId={listDroppableId}
            parentId={containerId ?? null}
          />
          {isAddMenuItemButtonVisible && (
            <WorkspaceSectionAddMenuItemButton
              container={
                isDefined(containerId)
                  ? {
                      id: containerId,
                      itemCount: workspaceNavigationMenuItems.filter(
                        (item) => item.parentId === containerId,
                      ).length,
                    }
                  : undefined
              }
            />
          )}
        </NavigationMenuItemDroppableSlot>
      </StyledListItemRow>
    </StyledList>
  );
};
