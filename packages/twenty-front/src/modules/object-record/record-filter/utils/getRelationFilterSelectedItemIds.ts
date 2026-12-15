import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';

export const getRelationFilterSelectedItemIds = ({
  isCurrentWorkspaceMemberSelected,
  selectedRecordIds,
}: Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
>): string[] => [
  ...(isCurrentWorkspaceMemberSelected
    ? [CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID]
    : []),
  ...selectedRecordIds,
];
