import { isArray, isBoolean, isDate, isNull, isString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type MutationRecordValues } from 'src/engine/twenty-orm/query-builder/workspace-mutation-query-builder';
import { normalizeRecordId } from 'src/engine/twenty-orm/repository/utils/normalize-record-id.util';
import { isJsonbFieldMetadataType } from 'src/engine/twenty-orm/sql/utils/serialize-jsonb-write-value.util';
import { type WorkspaceColumnShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const LONE_SURROGATE_PATTERN = /\p{Surrogate}/u;

const isJsonScalarWriteValue = (value: unknown): boolean =>
  isNull(value) ||
  (isString(value) && !LONE_SURROGATE_PATTERN.test(value)) ||
  isBoolean(value) ||
  Number.isFinite(value);

const isArrayColumn = ({ fieldMetadataType }: WorkspaceColumnShape): boolean =>
  fieldMetadataType === FieldMetadataType.ARRAY ||
  fieldMetadataType === FieldMetadataType.MULTI_SELECT;

const isFourDigitYearDate = (value: Date): boolean => {
  const year = value.getUTCFullYear();

  return year >= 1 && year <= 9999;
};

const isJsonEquivalentWriteValue = ({
  columnShape,
  value,
}: {
  columnShape: WorkspaceColumnShape | undefined;
  value: unknown;
}): boolean => {
  if (!isDefined(columnShape)) {
    return false;
  }

  if (isJsonbFieldMetadataType(columnShape.fieldMetadataType)) {
    return true;
  }

  if (isDate(value)) {
    return (
      columnShape.fieldMetadataType === FieldMetadataType.DATE_TIME &&
      isFourDigitYearDate(value)
    );
  }

  return (
    isJsonScalarWriteValue(value) ||
    (isArrayColumn(columnShape) &&
      isArray(value) &&
      value.every(isJsonScalarWriteValue))
  );
};

const getSortedColumnNamesKey = (recordValues: MutationRecordValues): string =>
  Object.keys(recordValues).sort().join(',');

export const canUpdateRecordsInOneStatement = ({
  recordValues,
  columnShapeByColumnName,
}: {
  recordValues: MutationRecordValues[];
  columnShapeByColumnName: Record<string, WorkspaceColumnShape>;
}): boolean => {
  const [firstRecordValues] = recordValues;

  if (!isDefined(firstRecordValues)) {
    return false;
  }

  const firstColumnNamesKey = getSortedColumnNamesKey(firstRecordValues);
  const hasUniqueRecordIds =
    new Set(recordValues.map(({ id }) => normalizeRecordId(id))).size ===
    recordValues.length;

  return (
    hasUniqueRecordIds &&
    recordValues.every(
      (singleRecordValues) =>
        getSortedColumnNamesKey(singleRecordValues) === firstColumnNamesKey &&
        Object.entries(singleRecordValues).every(
          ([columnName, value]) =>
            columnName === 'id' ||
            isJsonEquivalentWriteValue({
              columnShape: columnShapeByColumnName[columnName],
              value,
            }),
        ),
    )
  );
};
