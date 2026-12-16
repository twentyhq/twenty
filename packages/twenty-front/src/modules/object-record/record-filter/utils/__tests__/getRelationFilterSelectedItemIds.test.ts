import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { getRelationFilterSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterSelectedItemIds';
import { getRelationFilterValueFromSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterValueFromSelectedItemIds';

describe('getRelationFilterSelectedItemIds', () => {
  it('puts the current workspace member item before the record ids', () => {
    expect(
      getRelationFilterSelectedItemIds({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: ['b', 'a'],
      }),
    ).toEqual([CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID, 'b', 'a']);
  });

  it('keeps ids no record was found for', () => {
    const value = {
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: ['deleted-or-hidden-id', 'record-id'],
    };

    expect(
      getRelationFilterValueFromSelectedItemIds([
        ...getRelationFilterSelectedItemIds(value),
        'new-id',
      ]).selectedRecordIds,
    ).toEqual(['deleted-or-hidden-id', 'new-id', 'record-id']);
  });
});
