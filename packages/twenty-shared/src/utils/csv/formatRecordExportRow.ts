import { isDate, isString } from '@sniptt/guards';

import { AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordExportColumn } from '@/types/RecordExportColumn';
import { formatValueForCSV } from '@/utils/csv/formatValueForCSV';
import { sanitizeValueForCSVExport } from '@/utils/csv/sanitizeValueForCSVExport';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

const RELATED_RECORD_LIST_SEPARATOR = '; ';

// These aggregates count records, whatever the type of the aggregated field
const COUNT_AGGREGATE_OPERATIONS = new Set<`${AggregateOperations}`>([
  AggregateOperations.COUNT,
  AggregateOperations.COUNT_UNIQUE_VALUES,
  AggregateOperations.COUNT_EMPTY,
  AggregateOperations.COUNT_NOT_EMPTY,
  AggregateOperations.COUNT_TRUE,
  AggregateOperations.COUNT_FALSE,
]);

const RATIO_AGGREGATE_OPERATIONS = new Set<`${AggregateOperations}`>([
  AggregateOperations.PERCENTAGE_EMPTY,
  AggregateOperations.PERCENTAGE_NOT_EMPTY,
]);

const isAmountMicros = (column: RecordExportColumn) =>
  column.type === FieldMetadataType.CURRENCY &&
  (isDefined(column.aggregateOperation)
    ? !COUNT_AGGREGATE_OPERATIONS.has(column.aggregateOperation) &&
      !RATIO_AGGREGATE_OPERATIONS.has(column.aggregateOperation)
    : column.subFieldName === 'amountMicros');

const normalizeValue = ({
  column,
  value,
}: {
  column: RecordExportColumn;
  value: unknown;
}): unknown => {
  // A record without related records gets no aggregate back, which counts none of them
  if (
    isDefined(column.aggregateOperation) &&
    COUNT_AGGREGATE_OPERATIONS.has(column.aggregateOperation) &&
    !isDefined(value)
  ) {
    return 0;
  }

  if (isAmountMicros(column) && isDefined(value)) {
    return Number(value) / 1_000_000;
  }

  if (isDate(value)) {
    return column.type === FieldMetadataType.DATE
      ? value.toISOString().slice(0, 10)
      : value.toISOString();
  }

  if (column.type === FieldMetadataType.RAW_JSON && isString(value)) {
    return JSON.stringify(value);
  }

  return value;
};

const readFieldValue = ({
  column,
  record,
}: {
  column: RecordExportColumn;
  record: unknown;
}): unknown => {
  const value = isPlainObject(record) ? record[column.fieldName] : undefined;

  return normalizeValue({
    column,
    value: isDefined(column.subFieldName)
      ? isPlainObject(value)
        ? value[column.subFieldName]
        : undefined
      : value,
  });
};

const isEmptyListItem = (value: unknown) =>
  !isDefined(value) ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

const readRelatedRecordListValue = ({
  column: { relatedRecordList, relationFieldName, ...column },
  record,
}: {
  column: RecordExportColumn & {
    relatedRecordList: NonNullable<RecordExportColumn['relatedRecordList']>;
    relationFieldName: string;
  };
  record: Record<string, unknown>;
}): string => {
  const relatedRecords = record[relationFieldName];
  const listedRecords = Array.isArray(relatedRecords) ? relatedRecords : [];
  const totalCount = Number(record[relatedRecordList.totalCountKey]);
  // The server caps the related records it returns, so the count of the others ends the cell
  const leftOutCount = Number.isFinite(totalCount)
    ? totalCount - listedRecords.length
    : 0;

  return [
    ...listedRecords
      .map((relatedRecord) => readFieldValue({ column, record: relatedRecord }))
      .filter((value) => !isEmptyListItem(value))
      .map((value) => (isString(value) ? value : JSON.stringify(value))),
    ...(leftOutCount > 0 ? [`+${leftOutCount}`] : []),
  ].join(RELATED_RECORD_LIST_SEPARATOR);
};

const readColumnValue = ({
  column,
  record,
}: {
  column: RecordExportColumn;
  record: Record<string, unknown>;
}): unknown => {
  const { relatedRecordList, relationFieldName } = column;

  if (isDefined(relatedRecordList) && isDefined(relationFieldName)) {
    return readRelatedRecordListValue({
      column: { ...column, relatedRecordList, relationFieldName },
      record,
    });
  }

  return readFieldValue({
    column,
    record: isDefined(relationFieldName) ? record[relationFieldName] : record,
  });
};

export const formatRecordExportRow = ({
  columns,
  record,
}: {
  columns: RecordExportColumn[];
  record: Record<string, unknown>;
}): string =>
  columns
    .map((column) => {
      const value = readColumnValue({ column, record });

      return formatValueForCSV(
        isString(value) ? sanitizeValueForCSVExport(value) : value,
      );
    })
    .join(',') + '\n';
