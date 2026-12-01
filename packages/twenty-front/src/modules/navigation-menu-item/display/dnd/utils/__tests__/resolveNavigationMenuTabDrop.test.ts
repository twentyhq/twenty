import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';
import { resolveNavigationMenuTabDrop } from '@/navigation-menu-item/display/dnd/utils/resolveNavigationMenuTabDrop';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDropTarget } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDropTarget';

const moreButtonTarget = {
  id: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
} as unknown as DragDropProviderDropTarget<DragDropItemData>;

const pointer = { x: 0, y: 0 };

describe('resolveNavigationMenuTabDrop', () => {
  it('returns nothing without a target', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: null,
        pointer,
        sourceIndex: 0,
        tabCount: 3,
      }),
    ).toBeNull();
  });

  it('moves a tab dropped on More to the end', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: moreButtonTarget,
        pointer,
        sourceIndex: 0,
        tabCount: 3,
      }),
    ).toEqual({
      droppableId: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
      dropTargetIndex: 3,
    });
  });

  it('ignores a drop that would leave the tab where it is', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: moreButtonTarget,
        pointer,
        sourceIndex: 2,
        tabCount: 3,
      }),
    ).toBeNull();
  });
});
