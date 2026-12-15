import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { getRelationFilterValueFromSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterValueFromSelectedItemIds';

describe('getRelationFilterValueFromSelectedItemIds', () => {
  it('splits the current workspace member item from sorted record ids', () => {
    expect(
      getRelationFilterValueFromSelectedItemIds([
        'b',
        CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID,
        'a',
      ]),
    ).toEqual({
      isCurrentWorkspaceMemberSelected: true,
      selectedRecordIds: ['a', 'b'],
    });
  });

  it('returns an empty selection for no item', () => {
    expect(getRelationFilterValueFromSelectedItemIds([])).toEqual({
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: [],
    });
  });
});
