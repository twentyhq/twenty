import { isOneToManyLoaded } from '@/metadata-store/utils/isOneToManyLoaded';

const LOADED_VIEW = {
  id: 'view',
  viewFieldIds: ['field-1'],
  viewFilterIds: [],
  viewSortIds: [],
  viewGroupIds: [],
  viewFilterGroupIds: [],
  viewFieldGroupIds: [],
};

describe('isOneToManyLoaded', () => {
  it('is true when every relation has its id array, even an empty one', () => {
    expect(
      isOneToManyLoaded({
        parentMetadataEntityKey: 'views',
        parent: LOADED_VIEW,
      }),
    ).toBe(true);
  });

  it('is false when a relation has not been loaded', () => {
    const { viewSortIds: _viewSortIds, ...viewWithoutSorts } = LOADED_VIEW;

    expect(
      isOneToManyLoaded({
        parentMetadataEntityKey: 'views',
        parent: viewWithoutSorts,
      }),
    ).toBe(false);
  });
});
