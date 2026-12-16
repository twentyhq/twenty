import { isPlainObject } from 'twenty-shared/utils';

const LOGICAL_OPERATOR_KEYS = new Set<string>(['and', 'or', 'not']);

export const getRecordGqlOperationFilterFieldEntries = (
  filter: Record<string, unknown>,
): [string, unknown][] =>
  Object.entries(filter).flatMap(
    ([filterKey, filterValue]): [string, unknown][] => {
      if (!LOGICAL_OPERATOR_KEYS.has(filterKey)) {
        return [[filterKey, filterValue]];
      }

      return [filterValue]
        .flat()
        .filter(isPlainObject)
        .flatMap((subFilter) =>
          getRecordGqlOperationFilterFieldEntries(subFilter),
        );
    },
  );
