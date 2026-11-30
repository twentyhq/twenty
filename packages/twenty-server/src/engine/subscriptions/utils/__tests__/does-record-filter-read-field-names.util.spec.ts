import { doesRecordFilterReadFieldNames } from 'src/engine/subscriptions/utils/does-record-filter-read-field-names.util';

describe('doesRecordFilterReadFieldNames', () => {
  it('should find a field condition at the root of the filter', () => {
    expect(
      doesRecordFilterReadFieldNames({
        filter: { total: { gt: 10 } },
        fieldNames: ['total'],
      }),
    ).toBe(true);
  });

  it('should find a field condition nested under logical operators', () => {
    expect(
      doesRecordFilterReadFieldNames({
        filter: {
          and: [{ name: { like: '%a%' } }, { not: { total: { gt: 10 } } }],
        },
        fieldNames: ['total'],
      }),
    ).toBe(true);
  });

  it('should not match a filter reading other fields only', () => {
    expect(
      doesRecordFilterReadFieldNames({
        filter: { or: [{ name: { eq: 'total' } }, { price: { gt: 10 } }] },
        fieldNames: ['total'],
      }),
    ).toBe(false);
  });
});
