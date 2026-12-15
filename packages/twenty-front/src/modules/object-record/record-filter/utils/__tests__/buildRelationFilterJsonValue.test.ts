import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';

describe('buildRelationFilterJsonValue', () => {
  it('returns an empty string when nothing is selected', () => {
    expect(
      buildRelationFilterJsonValue({
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: [],
      }),
    ).toBe('');
  });

  it('serializes the selection', () => {
    expect(
      JSON.parse(
        buildRelationFilterJsonValue({
          isCurrentWorkspaceMemberSelected: true,
          selectedRecordIds: ['record-id'],
        }),
      ),
    ).toEqual({
      isCurrentWorkspaceMemberSelected: true,
      selectedRecordIds: ['record-id'],
    });
  });
});
