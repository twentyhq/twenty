import { type RecordSort } from '@/object-record/record-sort/types/RecordSort';
import { type ViewSort } from '@/views/types/ViewSort';
import { isRecordSortChangedFromView } from '@/views/utils/isRecordSortChangedFromView';
import { ViewSortDirection } from '~/generated-metadata/graphql';

const VIEW_SORT: ViewSort = {
  id: 'sort',
  fieldMetadataId: 'field',
  direction: ViewSortDirection.ASC,
};

const RECORD_SORT: RecordSort = {
  id: 'sort',
  fieldMetadataId: 'field',
  direction: ViewSortDirection.ASC,
};

describe('isRecordSortChangedFromView', () => {
  it.each<{ title: string; change: Partial<RecordSort>; isChanged: boolean }>([
    { title: 'a saved sort', change: {}, isChanged: false },
    {
      title: 'a saved sort removed and added back',
      change: { id: 'other-sort' },
      isChanged: false,
    },
    {
      title: 'another direction',
      change: { direction: ViewSortDirection.DESC },
      isChanged: true,
    },
    {
      title: 'an added sort',
      change: { id: 'other-sort', fieldMetadataId: 'other-field' },
      isChanged: true,
    },
  ])('returns $isChanged for $title', ({ change, isChanged }) => {
    expect(
      isRecordSortChangedFromView({
        recordSort: { ...RECORD_SORT, ...change },
        viewSorts: [VIEW_SORT],
      }),
    ).toBe(isChanged);
  });
});
