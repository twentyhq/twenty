import { isBoolean, isNonEmptyString, isNumber } from '@sniptt/guards';
import {
  type OrderBy,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { isOrderByDirection } from '@/object-record/graphql/utils/isOrderByDirection';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

const canCountBeforeValue = ({
  direction,
  value,
  isNonNullable = false,
}: {
  direction: OrderBy;
  value: unknown;
  isNonNullable?: boolean;
}) =>
  (isNonNullable || direction.endsWith('NullsLast')) &&
  (isNonEmptyString(value) || isNumber(value) || isBoolean(value));

export const canCountRecordsBeforeCursor = ({
  orderBy,
  record,
}: {
  orderBy: RecordGqlOperationOrderBy;
  record: ObjectRecord;
}) =>
  orderBy.every((entry) =>
    Object.entries(entry).every(([field, order]) => {
      const value: unknown = record[field];
      if (isOrderByDirection(order)) {
        return canCountBeforeValue({
          direction: order,
          value,
          isNonNullable: field === 'id' || field === 'position',
        });
      }

      return (
        isPlainObject(order) &&
        isPlainObject(value) &&
        Object.entries(order).every(
          ([key, direction]) =>
            isOrderByDirection(direction) &&
            canCountBeforeValue({ direction, value: value[key] }),
        )
      );
    }),
  );
