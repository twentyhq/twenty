import { getRecordIdsToSelectAfterLoad } from '@/object-record/record-selection/utils/getRecordIdsToSelectAfterLoad';

describe('getRecordIdsToSelectAfterLoad', () => {
  it('keeps only the ids that just loaded in a flat list', () => {
    expect(
      getRecordIdsToSelectAfterLoad({
        previouslyLoadedRecordIds: ['record-1', 'record-2'],
        loadedRecordIds: ['record-1', 'record-2', 'record-3'],
        isRecordGroup: false,
      }),
    ).toEqual(['record-3']);
  });

  it('keeps every loaded id of a group whose ids changed', () => {
    expect(
      getRecordIdsToSelectAfterLoad({
        previouslyLoadedRecordIds: ['record-1', 'record-2'],
        loadedRecordIds: ['record-1', 'record-2', 'record-3'],
        isRecordGroup: true,
      }),
    ).toEqual(['record-1', 'record-2', 'record-3']);
  });

  it('keeps no id of a group whose ids did not change', () => {
    expect(
      getRecordIdsToSelectAfterLoad({
        previouslyLoadedRecordIds: ['record-1', 'record-2'],
        loadedRecordIds: ['record-1', 'record-2'],
        isRecordGroup: true,
      }),
    ).toEqual([]);
  });
});
