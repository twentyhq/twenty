import { lazy, type ReactNode, Suspense } from 'react';

import { selectedNavigationMenuItemIdInEditModeState } from '@/navigation-menu-item/common/states/selectedNavigationMenuItemIdInEditModeState';
import { WorkspaceSectionListReadOnly } from '@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionListReadOnly';
import { useEditModeNavigationMenuItemClick } from '@/navigation-menu-item/edit/hooks/useEditModeNavigationMenuItemClick';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

const LazyWorkspaceSectionListDndKit = lazy(() =>
  import('@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionListDndKit').then(
    (module) => ({ default: module.WorkspaceSectionListDndKit }),
  ),
);

type NavigationMenuContainerEditableItemsProps = {
  containerId: string | null;
  topLevelItems: NavigationMenuItem[];
  folderChildrenById: Map<string, NavigationMenuItem[]>;
  renderSection?: (section: NavigationMenuItem) => ReactNode;
  hasAddItemRow?: boolean;
  shouldSuspendToParent?: boolean;
};

export const NavigationMenuContainerEditableItems = ({
  containerId,
  topLevelItems,
  folderChildrenById,
  renderSection,
  hasAddItemRow,
  shouldSuspendToParent = false,
}: NavigationMenuContainerEditableItemsProps) => {
  const selectedNavigationMenuItemIdInEditMode = useAtomStateValue(
    selectedNavigationMenuItemIdInEditModeState,
  );
  const handleNavigationMenuItemClick = useEditModeNavigationMenuItemClick();

  const editableItemsList = (
    <LazyWorkspaceSectionListDndKit
      containerId={containerId ?? undefined}
      filteredItems={topLevelItems}
      folderChildrenById={folderChildrenById}
      getEditModeProps={(item) => ({
        isSelectedInEditMode:
          selectedNavigationMenuItemIdInEditMode === item.id,
        onEditModeClick: () => handleNavigationMenuItemClick({ item }),
      })}
      onNavigationMenuItemClick={handleNavigationMenuItemClick}
      renderSection={renderSection}
      hasAddItemRow={hasAddItemRow}
    />
  );

  if (shouldSuspendToParent) {
    return editableItemsList;
  }

  return (
    <Suspense
      fallback={
        <WorkspaceSectionListReadOnly
          filteredItems={topLevelItems}
          folderChildrenById={folderChildrenById}
          renderSection={renderSection}
        />
      }
    >
      {editableItemsList}
    </Suspense>
  );
};
