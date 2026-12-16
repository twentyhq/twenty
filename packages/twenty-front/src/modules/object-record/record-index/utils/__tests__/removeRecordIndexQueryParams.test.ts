import { removeRecordIndexQueryParams } from '@/object-record/record-index/utils/removeRecordIndexQueryParams';

describe('removeRecordIndexQueryParams', () => {
  it('should remove sort, filter, filter display value and filter group params only', () => {
    const searchParams = new URLSearchParams(
      'sort[name]=DESC&filter[name][CONTAINS]=goo&filterDisplayValue[name][CONTAINS]=Goo&filterGroup[operator]=AND&viewId=view-id',
    );

    expect(removeRecordIndexQueryParams(searchParams).toString()).toBe(
      'viewId=view-id',
    );
  });

  it('should not change the params it was given', () => {
    const searchParams = new URLSearchParams('sort[name]=DESC');

    removeRecordIndexQueryParams(searchParams);

    expect(searchParams.get('sort[name]')).toBe('DESC');
  });
});
