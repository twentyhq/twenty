import { isPlainObject } from 'twenty-shared/utils';

// A record filter nests field conditions under and / or / not, at any depth
export const doesRecordFilterReadFieldNames = ({
  filter,
  fieldNames,
}: {
  filter: unknown;
  fieldNames: string[];
}): boolean => {
  if (Array.isArray(filter)) {
    return filter.some((nestedFilter) =>
      doesRecordFilterReadFieldNames({ filter: nestedFilter, fieldNames }),
    );
  }

  if (!isPlainObject(filter)) {
    return false;
  }

  return Object.entries(filter).some(
    ([key, nestedFilter]) =>
      fieldNames.includes(key) ||
      doesRecordFilterReadFieldNames({ filter: nestedFilter, fieldNames }),
  );
};
