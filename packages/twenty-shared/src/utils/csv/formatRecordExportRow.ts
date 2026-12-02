import { isDate, isNonEmptyString, isString } from '@sniptt/guards';

import { AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordExportColumn } from '@/types/RecordExportColumn';
import { convertCurrencyMicrosToCurrencyAmount } from '@/utils/currency/convertCurrencyMicrosToCurrencyAmount';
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
    return convertCurrencyMicrosToCurrencyAmount(Number(value));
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
    value: !isDefined(column.subFieldName)
      ? value
      : isPlainObject(value)
        ? value[column.subFieldName]
        : undefined,
  });
};

const isEmptyListItem = (value: unknown) =>
  !isDefined(value) ||
  (isString(value) && !isNonEmptyString(value)) ||
  (Array.isArray(value) && !isNonEmptyArray(value));

const toListItemText = (value: unknown): string => {
  if (isEmptyListItem(value)) {
    return '';
  }

  return isString(value) ? value : JSON.stringify(value);
};

const readConnectionNodes = (connection: unknown): unknown[] =>
  isPlainObject(connection) && Array.isArray(connection.edges)
    ? connection.edges.map((edge) =>
        isPlainObject(edge) ? edge.node : undefined,
      )
    : [];

// The server caps the related records it returns, so the count of the others ends each cell
const countLeftOutNodes = ({
  connection,
  nodeCount,
}: {
  connection: unknown;
  nodeCount: number;
}) => {
  const totalCount = isPlainObject(connection)
    ? Number(connection.totalCount)
    : NaN;

  return Number.isFinite(totalCount) ? totalCount - nodeCount : 0;
};

// A related record empty in every column of its list is left out, and the others keep their position in each cell
const readListCells = ({
  listColumns,
  connection,
}: {
  listColumns: RecordExportColumn[];
  connection: unknown;
}): [RecordExportColumn, string][] => {
  const nodes = readConnectionNodes(connection);
  const valuesByNode = nodes
    .map((node) =>
      listColumns.map((column) => readFieldValue({ column, record: node })),
    )
    .filter((values) => values.some((value) => !isEmptyListItem(value)));
  const leftOutCount = countLeftOutNodes({
    connection,
    nodeCount: nodes.length,
  });

  return listColumns.map((column, columnIndex) => [
    column,
    [
      ...valuesByNode.map((values) => toListItemText(values[columnIndex])),
      ...(leftOutCount > 0 ? [`+${leftOutCount}`] : []),
    ].join(RELATED_RECORD_LIST_SEPARATOR),
  ]);
};

const groupListColumnsByRelationFieldName = (columns: RecordExportColumn[]) =>
  columns.reduce((listColumnsByRelationFieldName, column) => {
    if (
      column.isRelatedRecordList === true &&
      isDefined(column.relationFieldName)
    ) {
      listColumnsByRelationFieldName.set(column.relationFieldName, [
        ...(listColumnsByRelationFieldName.get(column.relationFieldName) ?? []),
        column,
      ]);
    }

    return listColumnsByRelationFieldName;
  }, new Map<string, RecordExportColumn[]>());

// Reads records shaped as findMany returns them: related records under their relation, connections as edges
export const createRecordExportRowFormatter = (
  columns: RecordExportColumn[],
) => {
  const listColumnsByRelationFieldName =
    groupListColumnsByRelationFieldName(columns);

  return (record: Record<string, unknown>): string => {
    const listCellByColumn = new Map<RecordExportColumn, string>(
      [...listColumnsByRelationFieldName].flatMap(
        ([relationFieldName, listColumns]) =>
          readListCells({
            listColumns,
            connection: record[relationFieldName],
          }),
      ),
    );

    return (
      columns
        .map((column) => {
          const value =
            listCellByColumn.get(column) ??
            readFieldValue({
              column,
              record: isDefined(column.relationFieldName)
                ? record[column.relationFieldName]
                : record,
            });

          return formatValueForCSV(
            isString(value) ? sanitizeValueForCSVExport(value) : value,
          );
        })
        .join(',') + '\n'
    );
  };
};

export const formatRecordExportRow = ({
  columns,
  record,
}: {
  columns: RecordExportColumn[];
  record: Record<string, unknown>;
}): string => createRecordExportRowFormatter(columns)(record);
