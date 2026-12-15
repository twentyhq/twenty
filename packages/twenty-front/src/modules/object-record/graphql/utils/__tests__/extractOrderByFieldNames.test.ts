import { extractOrderByFieldNames } from '@/object-record/graphql/utils/extractOrderByFieldNames';
import { type RecordGqlOperationOrderBy } from 'twenty-shared/types';

describe('extractOrderByFieldNames', () => {
  it('should always include the id field', () => {
    expect(extractOrderByFieldNames([])).toEqual({ id: true });
  });

  it('should extract top-level field names', () => {
    const orderBy: RecordGqlOperationOrderBy = [
      { createdAt: 'AscNullsFirst' },
      { name: 'DescNullsLast' },
    ];

    expect(extractOrderByFieldNames(orderBy)).toEqual({
      id: true,
      createdAt: true,
      name: true,
    });
  });

  it('should collect composite sub-fields within and across sort entries', () => {
    const orderBy: RecordGqlOperationOrderBy = [
      {
        address: {
          addressCity: 'AscNullsFirst',
          addressCountry: 'DescNullsLast',
        },
      },
      { address: { addressPostcode: 'AscNullsLast' } },
    ];

    expect(extractOrderByFieldNames(orderBy)).toEqual({
      id: true,
      address: {
        addressCity: true,
        addressCountry: true,
        addressPostcode: true,
      },
    });
  });

  it('should ignore nested values that are not directions', () => {
    const orderBy: RecordGqlOperationOrderBy = [
      {
        name: { firstName: 'AscNullsFirst', meta: { source: 'AscNullsFirst' } },
        owner: { name: { firstName: 'AscNullsFirst' } },
      },
    ];

    expect(extractOrderByFieldNames(orderBy)).toEqual({
      id: true,
      name: { firstName: true },
    });
  });
});
