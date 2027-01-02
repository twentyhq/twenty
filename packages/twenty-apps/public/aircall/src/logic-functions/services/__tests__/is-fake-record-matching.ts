import { isDefined } from 'twenty-sdk/utils';

export type FakeFilter = { [key: string]: unknown };

const isValueMatching = ({
  value,
  condition,
}: {
  value: unknown;
  condition: object;
}): boolean => {
  if ('eq' in condition) {
    return value === condition.eq;
  }

  if ('in' in condition) {
    return Array.isArray(condition.in) && condition.in.includes(value);
  }

  if ('ilike' in condition) {
    return (
      String(value).toLowerCase() ===
      String(condition.ilike).replace(/\\(.)/g, '$1').toLowerCase()
    );
  }

  if ('like' in condition) {
    return JSON.stringify(value) === condition.like;
  }

  if ('is' in condition) {
    return isDefined(value) === (condition.is === 'NOT_NULL');
  }

  return (
    isDefined(value) &&
    isFakeRecordMatching({ record: value, filter: condition })
  );
};

export const isFakeRecordMatching = ({
  record,
  filter,
}: {
  record: object;
  filter: object;
}): boolean =>
  Object.entries(filter).every(([key, condition]) => {
    if (key === 'and') {
      return condition.every((nestedFilter: FakeFilter) =>
        isFakeRecordMatching({ record, filter: nestedFilter }),
      );
    }

    if (key === 'or') {
      return condition.some((nestedFilter: FakeFilter) =>
        isFakeRecordMatching({ record, filter: nestedFilter }),
      );
    }

    return isValueMatching({
      value: new Map(Object.entries(record)).get(key),
      condition,
    });
  });
