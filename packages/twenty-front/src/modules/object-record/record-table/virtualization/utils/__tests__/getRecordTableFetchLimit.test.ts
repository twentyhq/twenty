import { getRecordTableFetchLimit } from '@/object-record/record-table/virtualization/utils/getRecordTableFetchLimit';
import { QUERY_DEFAULT_LIMIT_RECORDS } from 'twenty-shared/constants';

describe('getRecordTableFetchLimit', () => {
  it('only requests the displayed rows when the widget fits in one page', () => {
    expect(getRecordTableFetchLimit({ recordLimit: 12 })).toBe(12);
  });

  it('keeps the default first page for larger and uncapped tables', () => {
    expect(getRecordTableFetchLimit({})).toBe(QUERY_DEFAULT_LIMIT_RECORDS);
    expect(
      getRecordTableFetchLimit({
        recordLimit: QUERY_DEFAULT_LIMIT_RECORDS + 5,
      }),
    ).toBe(QUERY_DEFAULT_LIMIT_RECORDS);
  });

  it('trims an offset fetch to the remaining rows of a capped widget', () => {
    expect(
      getRecordTableFetchLimit({ recordLimit: 75, offset: 60, pageSize: 20 }),
    ).toBe(15);
    expect(getRecordTableFetchLimit({ offset: 60, pageSize: 20 })).toBe(20);
  });

  it('skips a range past the end when the limit shrinks', () => {
    expect(
      getRecordTableFetchLimit({ recordLimit: 12, offset: 20, pageSize: 10 }),
    ).toBe(0);
  });
});
