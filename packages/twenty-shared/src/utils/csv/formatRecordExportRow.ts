import { isDate, isNonEmptyString, isString } from '@sniptt/guards';

import { AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordExportColumn } from '@/types/RecordExportColumn';
import { formatValueForCSV } from '@/utils/csv/formatValueForCSV';
import { sanitizeValueForCSVExport } from '@/utils/csv/sanitizeValueForCSVExport';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

const RELATED_RECORD_LIST_SEPARATOR = '; ';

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

const readSubFieldValue = ({
  value,
  subFieldName,
}: {
  value: unknown;
  subFieldName?: string;
}): unknown => {
  if (!isDefined(subFieldName)) {
    return value;
  }

  return isPlainObject(value) ? value[subFieldName] : undefined;
};

const keepSelectedKeys = ({
  value,
  selectedKeys,
}: {
  value: unknown;
  selectedKeys?: string[];
}): unknown => {
  if (!isDefined(selectedKeys)) {
    return value;
  }

  const pickSelectedKeys = (item: unknown) =>
    isPlainObject(item)
      ? Object.fromEntries(
          selectedKeys
            .filter((selectedKey) =>
              Object.prototype.hasOwnProperty.call(item, selectedKey),
            )
            .map((selectedKey) => [selectedKey, item[selectedKey]]),
        )
      : item;

  return Array.isArray(value)
    ? value.map(pickSelectedKeys)
    : pickSelectedKeys(value);
};

const readFieldValue = ({
  column,
  record,
}: {
  column: RecordExportColumn;
  record: unknown;
}): unknown =>
  normalizeValue({
    column,
    value: keepSelectedKeys({
      value: readSubFieldValue({
        value: isPlainObject(record) ? record[column.fieldName] : undefined,
        subFieldName: column.subFieldName,
      }),
      selectedKeys: column.selectedKeys,
    }),
  });

const isEmptyListItem = (value: unknown) =>
  !isDefined(value) ||
  (isString(value) && !isNonEmptyString(value)) ||
  (Array.isArray(value) && !isNonEmptyArray(value));

const getRelatedRecords = ({
  record,
  recordKey,
}: {
  record: Record<string, unknown>;
  recordKey: string;
}): unknown[] => {
  const relatedRecords = record[recordKey];

  return Array.isArray(relatedRecords) ? relatedRecords : [];
};

// A related record empty in every column of its list is left out, and the others keep their position in each cell
const findListedRecordsByRecordKey = ({
  columns,
  record,
}: {
  columns: RecordExportColumn[];
  record: Record<string, unknown>;
}): Map<string, unknown[]> => {
  const listColumnsByRecordKey = new Map<string, RecordExportColumn[]>();

  for (const column of columns) {
    if (isDefined(column.relatedRecordList)) {
      const { recordKey } = column.relatedRecordList;

      listColumnsByRecordKey.set(recordKey, [
        ...(listColumnsByRecordKey.get(recordKey) ?? []),
        column,
      ]);
    }
  }

  return new Map(
    [...listColumnsByRecordKey].map(([recordKey, listColumns]) => [
      recordKey,
      getRelatedRecords({ record, recordKey }).filter((relatedRecord) =>
        listColumns.some(
          (listColumn) =>
            !isEmptyListItem(
              readFieldValue({ column: listColumn, record: relatedRecord }),
            ),
        ),
      ),
    ]),
  );
};

const toListItemText = (value: unknown): string => {
  if (isEmptyListItem(value)) {
    return '';
  }

  return isString(value) ? value : JSON.stringify(value);
};

const readRelatedRecordListValue = ({
  column,
  relatedRecordList: { recordKey, totalCountKey },
  listedRecords,
  record,
}: {
  column: RecordExportColumn;
  relatedRecordList: NonNullable<RecordExportColumn['relatedRecordList']>;
  listedRecords: unknown[];
  record: Record<string, unknown>;
}): string => {
  const totalCount = Number(record[totalCountKey]);
  // The server caps the related records it returns, so the count of the others ends the cell
  const leftOutCount = Number.isFinite(totalCount)
    ? totalCount - getRelatedRecords({ record, recordKey }).length
    : 0;

  return [
    ...listedRecords.map((relatedRecord) =>
      toListItemText(readFieldValue({ column, record: relatedRecord })),
    ),
    ...(leftOutCount > 0 ? [`+${leftOutCount}`] : []),
  ].join(RELATED_RECORD_LIST_SEPARATOR);
};

const readColumnValue = ({
  column,
  record,
  listedRecordsByRecordKey,
}: {
  column: RecordExportColumn;
  record: Record<string, unknown>;
  listedRecordsByRecordKey: Map<string, unknown[]>;
}): unknown => {
  const { relatedRecordList, relationFieldName } = column;

  if (isDefined(relatedRecordList)) {
    return readRelatedRecordListValue({
      column,
      relatedRecordList,
      listedRecords:
        listedRecordsByRecordKey.get(relatedRecordList.recordKey) ?? [],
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
}): string => {
  const listedRecordsByRecordKey = findListedRecordsByRecordKey({
    columns,
    record,
  });

  return (
    columns
      .map((column) => {
        const value = readColumnValue({
          column,
          record,
          listedRecordsByRecordKey,
        });

        return formatValueForCSV(
          isString(value) ? sanitizeValueForCSVExport(value) : value,
        );
      })
      .join(',') + '\n'
  );
};
