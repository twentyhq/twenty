import {
  type RecordGqlFields,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { isOrderByDirection } from '@/object-record/graphql/utils/isOrderByDirection';

export const extractOrderByFieldNames = (
  orderBy: RecordGqlOperationOrderBy,
): RecordGqlFields => {
  const gqlFields: Record<string, true | Record<string, true>> = { id: true };

  for (const entry of orderBy) {
    for (const [fieldName, value] of Object.entries(entry)) {
      if (isOrderByDirection(value)) {
        gqlFields[fieldName] = true;
        continue;
      }

      if (!isPlainObject(value)) {
        continue;
      }

      const previousFields = gqlFields[fieldName];
      const subFields: Record<string, true> = isPlainObject(previousFields)
        ? { ...previousFields }
        : {};

      for (const [subFieldName, subValue] of Object.entries(value)) {
        if (isOrderByDirection(subValue)) {
          subFields[subFieldName] = true;
        }
      }

      if (Object.keys(subFields).length > 0) {
        gqlFields[fieldName] = subFields;
      }
    }
  }

  return gqlFields;
};
