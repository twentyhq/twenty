import { isUndefined } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { type WorkspaceColumnShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';
import { getWrittenIconFieldNames } from 'src/engine/twenty-orm/utils/get-written-icon-field-names.util';

const pickWrittenProperties = (value: unknown): Record<string, unknown> =>
  isPlainObject(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          ([, propertyValue]) => !isUndefined(propertyValue),
        ),
      )
    : {};

export const mergeIconFieldValuesWithStoredRecord = <
  TData extends Record<string, unknown>,
>({
  data,
  storedRecord,
  columnShapeByColumnName,
}: {
  data: TData;
  storedRecord: Record<string, unknown> | undefined;
  columnShapeByColumnName: Record<string, WorkspaceColumnShape>;
}): TData => {
  const mergedIconFieldValues = Object.fromEntries(
    getWrittenIconFieldNames({ data, columnShapeByColumnName }).map(
      (fieldName) => {
        const storedValue = storedRecord?.[fieldName];

        return [
          fieldName,
          {
            ...(isPlainObject(storedValue) ? storedValue : {}),
            ...pickWrittenProperties(data[fieldName]),
          },
        ];
      },
    ),
  );

  return { ...data, ...mergedIconFieldValues };
};
