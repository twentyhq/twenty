import { parseRelationFilterValue } from '@/object-record/record-filter/utils/parseRelationFilterValue';

const RECORD_ID = '20202020-0000-4000-8000-000000000001';

describe('parseRelationFilterValue', () => {
  it('returns an empty selection for an empty value', () => {
    expect(parseRelationFilterValue('')).toEqual({
      isCurrentWorkspaceMemberSelected: false,
      isCurrentRecordSelected: false,
      selectedRecordIds: [],
    });
    expect(parseRelationFilterValue(null)).toEqual(
      parseRelationFilterValue(undefined),
    );
  });

  it('reads the JSON value', () => {
    expect(
      parseRelationFilterValue(
        JSON.stringify({
          isCurrentWorkspaceMemberSelected: true,
          isCurrentRecordSelected: true,
          selectedRecordIds: [RECORD_ID],
        }),
      ),
    ).toEqual({
      isCurrentWorkspaceMemberSelected: true,
      isCurrentRecordSelected: true,
      selectedRecordIds: [RECORD_ID],
    });
  });

  it('defaults the flags missing from the JSON value', () => {
    expect(
      parseRelationFilterValue(JSON.stringify({ selectedRecordIds: [] })),
    ).toEqual({
      isCurrentWorkspaceMemberSelected: false,
      isCurrentRecordSelected: false,
      selectedRecordIds: [],
    });
  });

  it('reads a bare record id and a JSON array of ids', () => {
    expect(parseRelationFilterValue(RECORD_ID).selectedRecordIds).toEqual([
      RECORD_ID,
    ]);
    expect(
      parseRelationFilterValue(JSON.stringify([RECORD_ID])).selectedRecordIds,
    ).toEqual([RECORD_ID]);
  });

  it('returns no ids for a value that is not an id', () => {
    expect(parseRelationFilterValue('not-an-id').selectedRecordIds).toEqual([]);
  });
});
