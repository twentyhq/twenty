import { FieldMetadataType } from 'twenty-shared/types';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

import { buildStoredComputedColumnsUpdateStatement } from 'src/engine/twenty-orm/sql/utils/build-stored-computed-columns-update-statement.util';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const buildTableShape = ({
  nameSingular,
  columnNames,
  overrides = {},
}: {
  nameSingular: string;
  columnNames: string[];
  overrides?: Partial<WorkspaceTableShape>;
}): WorkspaceTableShape => ({
  objectMetadataId: `${nameSingular}-object`,
  nameSingular,
  schemaName: 'workspace',
  tableName: nameSingular,
  columnShapeByColumnName: Object.fromEntries(
    columnNames.map((columnName) => [
      columnName,
      {
        columnName,
        fieldMetadataId: `${nameSingular}-${columnName}`,
        fieldName: columnName,
        fieldMetadataType: FieldMetadataType.TEXT,
      },
    ]),
  ),
  columnNames,
  relationShapeByFieldName: {},
  hasDeletedAtColumn: true,
  ...overrides,
});

const REGION_TABLE_SHAPE = buildTableShape({
  nameSingular: 'region',
  columnNames: ['id', 'rate', 'deletedAt'],
});

const SUPPLIER_TABLE_SHAPE = buildTableShape({
  nameSingular: 'supplier',
  columnNames: ['id', 'regionId', 'weightedCount', 'deletedAt'],
  overrides: {
    relationShapeByFieldName: {
      region: {
        fieldName: 'region',
        fieldMetadataId: 'supplier-region',
        relationType: RelationType.MANY_TO_ONE,
        targetObjectMetadataId: REGION_TABLE_SHAPE.objectMetadataId,
        targetFieldMetadataId: null,
        joinColumnName: 'regionId',
      },
    },
  },
});

const GADGET_COUNT =
  '(SELECT count(*) FROM "workspace"."gadget" AS "aggregate0" WHERE "aggregate0"."supplierId" = "record"."id")';

describe('buildStoredComputedColumnsUpdateStatement', () => {
  it('should not build a statement for a pass without column', () => {
    expect(
      buildStoredComputedColumnsUpdateStatement({
        tableShape: SUPPLIER_TABLE_SHAPE,
        storedComputedColumnPass: {
          computedColumnShapes: [],
          computedLookupShapes: [],
        },
        getTableShape: () => REGION_TABLE_SHAPE,
        shouldMaintainUpdatedAt: false,
      }),
    ).toBeUndefined();
  });

  it('should write the records whose computed value differs, joining a lookup but not an aggregate', () => {
    expect(
      buildStoredComputedColumnsUpdateStatement({
        tableShape: SUPPLIER_TABLE_SHAPE,
        storedComputedColumnPass: {
          computedColumnShapes: [
            {
              columnName: 'weightedCount',
              sqlType: 'double precision',
              expression: `${GADGET_COUNT} * "lookup0"."rate"`,
              dependencies: [
                { alias: 'record', fieldMetadataId: 'supplier-region' },
                { alias: 'lookup0', fieldMetadataId: 'region-rate' },
                { alias: 'aggregate0', fieldMetadataId: 'gadget-price' },
              ],
            },
          ],
          computedLookupShapes: [
            { alias: 'lookup0', relationFieldName: 'region' },
          ],
        },
        getTableShape: () => REGION_TABLE_SHAPE,
        shouldMaintainUpdatedAt: false,
      }),
    ).toBe(
      [
        'UPDATE "workspace"."supplier" AS "target"',
        'SET "weightedCount" = "source"."weightedCount"',
        `FROM (SELECT * FROM (SELECT "record"."id", "record"."regionId", "record"."deletedAt", (${GADGET_COUNT} * "lookup0"."rate")::double precision AS "weightedCount"`,
        'FROM "workspace"."supplier" AS "record"',
        'LEFT JOIN "workspace"."region" AS "lookup0" ON "lookup0"."id" = "record"."regionId" AND "lookup0"."deletedAt" IS NULL) AS "computed"',
        'WHERE "computed"."id" = ANY(:recordIds) OFFSET 0) AS "source"',
        'WHERE "target"."id" = "source"."id"',
        'AND "target"."deletedAt" IS NULL',
        'AND ("target"."weightedCount") IS DISTINCT FROM ("source"."weightedCount")',
        'RETURNING "target"."id" AS "id", "target"."weightedCount" AS "weightedCount"',
      ].join(' '),
    );
  });
  it('should stamp updatedAt on the records it writes when asked to, as any other update does', () => {
    const tableShape = buildTableShape({
      nameSingular: 'gadget',
      columnNames: ['id', 'price', 'doubledPrice', 'updatedAt', 'deletedAt'],
    });
    const buildStatement = (shouldMaintainUpdatedAt: boolean) =>
      buildStoredComputedColumnsUpdateStatement({
        tableShape,
        storedComputedColumnPass: {
          computedColumnShapes: [
            {
              columnName: 'doubledPrice',
              sqlType: 'double precision',
              expression: '"record"."price" * 2',
              dependencies: [
                { alias: 'record', fieldMetadataId: 'gadget-price' },
              ],
            },
          ],
          computedLookupShapes: [],
        },
        getTableShape: () => tableShape,
        shouldMaintainUpdatedAt,
      });

    expect(buildStatement(true)).toContain(
      'SET "doubledPrice" = "source"."doubledPrice", "updatedAt" = CURRENT_TIMESTAMP FROM',
    );
    expect(buildStatement(false)).toContain(
      'SET "doubledPrice" = "source"."doubledPrice" FROM',
    );
    expect(
      buildStoredComputedColumnsUpdateStatement({
        tableShape: SUPPLIER_TABLE_SHAPE,
        storedComputedColumnPass: {
          computedColumnShapes: [
            {
              columnName: 'weightedCount',
              sqlType: 'double precision',
              expression: GADGET_COUNT,
              dependencies: [],
            },
          ],
          computedLookupShapes: [],
        },
        getTableShape: () => REGION_TABLE_SHAPE,
        shouldMaintainUpdatedAt: true,
      }),
    ).not.toContain('updatedAt');
  });
});
