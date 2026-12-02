import { SortableDroppable } from '@dnd-kit/dom/sortable';

import { NAVIGATION_MENU_TAB_DND_GROUPS } from '@/navigation-menu-item/common/constants/NavigationMenuTabDndGroups';
import { NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID } from '@/navigation-menu-item/common/constants/NavigationMenuTabMoreButtonDroppableId';
import { resolveNavigationMenuTabDrop } from '@/navigation-menu-item/display/dnd/utils/resolveNavigationMenuTabDrop';
import { type DragDropItemData } from '@/ui/utilities/drag-and-drop/types/DragDropItemData';
import { type DragDropProviderDropTarget } from '@/ui/utilities/drag-and-drop/types/DragDropProviderDropTarget';

const moreButtonTarget = {
  id: NAVIGATION_MENU_TAB_MORE_BUTTON_DROPPABLE_ID,
} as unknown as DragDropProviderDropTarget<DragDropItemData>;

const pointer = { x: 0, y: 0 };

const ROW_RECTANGLE = { left: 0, top: 100, width: 200, height: 40 };

const createSortableTarget = (
  data: Record<string, unknown>,
): DragDropProviderDropTarget<DragDropItemData> => {
  const target = Object.create(SortableDroppable.prototype);

  Object.defineProperty(target, 'id', { value: 'hovered-row' });
  Object.defineProperty(target, 'data', { value: data });
  Object.defineProperty(target, 'shape', {
    value: { boundingRectangle: ROW_RECTANGLE },
  });

  return target;
};

const createMoreMenuRowTarget = (index: number) =>
  createSortableTarget({
    droppableId: NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU,
    index,
    orientation: 'horizontal',
  });

const pointerAboveRowMidpoint = { x: 0, y: 110 };
const pointerBelowRowMidpoint = { x: 0, y: 130 };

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

  it('ignores a sidebar item under the pointer', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: createSortableTarget({ sourceDroppableId: 'workspace' }),
        pointer: pointerAboveRowMidpoint,
        sourceIndex: 0,
        tabCount: 3,
      }),
    ).toBeNull();
  });

  it('ignores a sidebar list slot under the pointer', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: {
          id: 'workspace-slot',
          data: { droppableId: 'workspace', index: 2 },
        } as unknown as DragDropProviderDropTarget<DragDropItemData>,
        pointer,
        sourceIndex: 0,
        tabCount: 3,
      }),
    ).toBeNull();
  });

  it('drops below a More row when the pointer is above its midpoint', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: createMoreMenuRowTarget(3),
        pointer: pointerAboveRowMidpoint,
        sourceIndex: 0,
        tabCount: 5,
      }),
    ).toEqual({
      droppableId: NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU,
      dropTargetIndex: 4,
    });
  });

  it('drops above a More row when the pointer is below its midpoint', () => {
    expect(
      resolveNavigationMenuTabDrop({
        target: createMoreMenuRowTarget(3),
        pointer: pointerBelowRowMidpoint,
        sourceIndex: 0,
        tabCount: 5,
      }),
    ).toEqual({
      droppableId: NAVIGATION_MENU_TAB_DND_GROUPS.MORE_MENU,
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
