import { getNewlyLoadedSelectableRecordIds } from '@/object-record/record-selection/utils/getNewlyLoadedSelectableRecordIds';

describe('getNewlyLoadedSelectableRecordIds', () => {
  it('keeps the loaded ids that are new and selectable', () => {
    expect(
      getNewlyLoadedSelectableRecordIds({
        previouslyLoadedRecordIds: ['record-1', 'record-2'],
        loadedRecordIds: ['record-1', 'record-2', 'record-3', 'record-4'],
        selectableRecordIds: ['record-1', 'record-2', 'record-3'],
      }),
    ).toEqual(['record-3']);
  });
});
