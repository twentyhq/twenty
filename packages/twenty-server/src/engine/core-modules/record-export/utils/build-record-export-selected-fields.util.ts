import { type RecordExportColumn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';

const addColumnToFields = ({
  fields,
  column: { fieldName, subFieldName },
}: {
  fields: CommonSelectedFields['fields'];
  column: Pick<RecordExportColumn, 'fieldName' | 'subFieldName'>;
}): CommonSelectedFields['fields'] => {
  if (!isDefined(subFieldName)) {
    return { ...fields, [fieldName]: true };
  }

  const subFields = fields[fieldName];

  return {
    ...fields,
    [fieldName]: {
      ...(typeof subFields === 'object' ? subFields : {}),
      [subFieldName]: true,
    },
  };
};

export const buildRecordExportSelectedFields = (
  columns: RecordExportColumn[],
): CommonSelectedFields =>
  columns.reduce<CommonSelectedFields>(
    (selectedFields, column) => {
      if (!isDefined(column.relationFieldName)) {
        return {
          ...selectedFields,
          fields: addColumnToFields({ fields: selectedFields.fields, column }),
        };
      }

      const relation = selectedFields.relations[column.relationFieldName];

      return {
        ...selectedFields,
        relations: {
          ...selectedFields.relations,
          [column.relationFieldName]: {
            fieldName: column.relationFieldName,
            selectedFields: {
              fields: addColumnToFields({
                fields: relation?.selectedFields.fields ?? {},
                column,
              }),
              aggregates: [],
              relations: {},
            },
          },
        },
      };
    },
    { fields: {}, aggregates: [], relations: {} },
  );
