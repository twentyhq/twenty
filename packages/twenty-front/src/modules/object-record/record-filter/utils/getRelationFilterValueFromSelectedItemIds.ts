import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';

export const getRelationFilterValueFromSelectedItemIds = (
  selectedItemIds: string[],
): Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
> => ({
  isCurrentWorkspaceMemberSelected: selectedItemIds.includes(
    CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID,
  ),
  selectedRecordIds: selectedItemIds
    .filter(
      (selectedItemId) =>
        selectedItemId !== CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID,
    )
    .sort(),
});
