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

  it('collects composite sub-fields across sort entries', () => {
    const orderBy: RecordGqlOperationOrderBy = [
      { name: { firstName: 'AscNullsFirst' } },
      { name: { lastName: 'DescNullsLast' } },
    ];

    expect(extractOrderByFieldNames(orderBy)).toEqual({
      id: true,
      name: { firstName: true, lastName: true },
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
