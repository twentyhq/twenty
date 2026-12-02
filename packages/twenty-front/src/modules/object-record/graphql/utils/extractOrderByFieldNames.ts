import {
  type RecordGqlFields,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { deepMerge, isPlainObject } from 'twenty-shared/utils';

import { isOrderByDirection } from '@/object-record/graphql/utils/isOrderByDirection';

export const extractOrderByFieldNames = (
  orderBy: RecordGqlOperationOrderBy,
): RecordGqlFields => {
  let gqlFields: RecordGqlFields = {
    id: true,
  };

  for (const entry of orderBy) {
    for (const [fieldName, value] of Object.entries(entry)) {
      if (isOrderByDirection(value)) {
        gqlFields[fieldName] = true;
      } else if (isPlainObject(value)) {
        const subFields: RecordGqlFields = {};

        for (const [subFieldName, subValue] of Object.entries(
          value as Record<string, unknown>,
        )) {
          if (isOrderByDirection(subValue)) {
            subFields[subFieldName] = true;
          }
        }
        if (Object.keys(subFields).length > 0) {
          gqlFields = deepMerge(gqlFields, { [fieldName]: subFields });
        }
      }
    }
  }

  return gqlFields;
};
