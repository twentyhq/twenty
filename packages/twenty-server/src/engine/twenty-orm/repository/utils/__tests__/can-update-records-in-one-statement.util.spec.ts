import { FieldMetadataType } from 'twenty-shared/types';

import { type MutationRecordValues } from 'src/engine/twenty-orm/query-builder/workspace-mutation-query-builder';
import { canUpdateRecordsInOneStatement } from 'src/engine/twenty-orm/repository/utils/can-update-records-in-one-statement.util';
import { type WorkspaceColumnShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const buildColumnShape = ({
  columnName,
  fieldMetadataType,
}: Pick<
  WorkspaceColumnShape,
  'columnName' | 'fieldMetadataType'
>): WorkspaceColumnShape => ({
  columnName,
  fieldMetadataId: `field-${columnName}`,
  fieldName: columnName,
  fieldMetadataType,
});

const COLUMN_SHAPE_BY_COLUMN_NAME = {
  id: buildColumnShape({
    columnName: 'id',
    fieldMetadataType: FieldMetadataType.UUID,
  }),
  name: buildColumnShape({
    columnName: 'name',
    fieldMetadataType: FieldMetadataType.TEXT,
  }),
  score: buildColumnShape({
    columnName: 'score',
    fieldMetadataType: FieldMetadataType.NUMBER,
  }),
  tags: buildColumnShape({
    columnName: 'tags',
    fieldMetadataType: FieldMetadataType.ARRAY,
  }),
  closeDate: buildColumnShape({
    columnName: 'closeDate',
    fieldMetadataType: FieldMetadataType.DATE,
  }),
  closedAt: buildColumnShape({
    columnName: 'closedAt',
    fieldMetadataType: FieldMetadataType.DATE_TIME,
  }),
  settings: buildColumnShape({
    columnName: 'settings',
    fieldMetadataType: FieldMetadataType.RAW_JSON,
  }),
};

const canUpdate = (recordValues: MutationRecordValues[]) =>
  canUpdateRecordsInOneStatement({
    recordValues,
    columnShapeByColumnName: COLUMN_SHAPE_BY_COLUMN_NAME,
  });

describe('canUpdateRecordsInOneStatement', () => {
  it('should accept records writing the same columns with JSON-safe values', () => {
    expect(
      canUpdate([
        { id: 'one', name: 'Acme', score: 1.5, tags: ['a', null] },
        { id: 'two', name: null, score: 0, tags: [] },
      ]),
    ).toBe(true);
  });

  it('should refuse an empty batch', () => {
    expect(canUpdate([])).toBe(false);
  });

  it('should refuse records writing different columns', () => {
    expect(
      canUpdate([
        { id: 'one', name: 'Acme' },
        { id: 'two', score: 2 },
      ]),
    ).toBe(false);
  });

  it('should refuse a batch writing the same record twice', () => {
    expect(
      canUpdate([
        { id: 'one', name: 'Acme' },
        { id: 'one', name: 'Globex' },
      ]),
    ).toBe(false);
  });

  it('should refuse a batch writing the same record twice with different id cases', () => {
    expect(
      canUpdate([
        { id: 'one', name: 'Acme' },
        { id: 'ONE', name: 'Globex' },
      ]),
    ).toBe(false);
  });

  it('should refuse a column the table does not have', () => {
    expect(canUpdate([{ id: 'one', missing: 'value' }])).toBe(false);
  });

  it('should accept a date object only on a date-time column', () => {
    expect(canUpdate([{ id: 'one', closedAt: new Date(0) }])).toBe(true);
    expect(canUpdate([{ id: 'one', closeDate: new Date(0) }])).toBe(false);
    expect(canUpdate([{ id: 'one', name: new Date(0) }])).toBe(false);
  });

  it.each([
    ['an invalid date', new Date(Number.NaN)],
    ['a date past year 9999', new Date('+010000-01-01T00:00:00Z')],
  ])('should refuse %s on a date-time column', (_, value) => {
    expect(canUpdate([{ id: 'one', closedAt: value }])).toBe(false);
  });

  it('should refuse an array on a column that is not an array column', () => {
    expect(canUpdate([{ id: 'one', name: ['Acme'] }])).toBe(false);
  });

  it('should accept any value on a JSON column', () => {
    expect(canUpdate([{ id: 'one', settings: { nested: [1, 2] } }])).toBe(true);
  });

  it.each([
    ['a non-finite number', { score: Number.NaN }],
    ['a bigint', { score: BigInt(1) }],
    ['an object on a scalar column', { score: { amount: 1 } }],
    ['a string with a lone surrogate', { name: 'Launch \uD83D' }],
    ['an array element with a lone surrogate', { tags: ['\uDE80'] }],
  ])('should refuse %s', (_, recordValues) => {
    expect(canUpdate([{ id: 'one', ...recordValues }])).toBe(false);
  });
});
