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
      }),
    ).toBe(
      [
        'UPDATE "workspace"."supplier" AS "target"',
        'SET "weightedCount" = "source"."weightedCount"',
        `FROM (SELECT "record"."id", "record"."regionId", "record"."deletedAt", (${GADGET_COUNT} * "lookup0"."rate")::double precision AS "weightedCount"`,
        'FROM "workspace"."supplier" AS "record"',
        'LEFT JOIN "workspace"."region" AS "lookup0" ON "lookup0"."id" = "record"."regionId" AND "lookup0"."deletedAt" IS NULL) AS "source"',
        'WHERE "source"."id" = ANY(:recordIds)',
        'AND "target"."id" = "source"."id"',
        'AND "target"."deletedAt" IS NULL',
        'AND ("target"."weightedCount") IS DISTINCT FROM ("source"."weightedCount")',
        'RETURNING "target"."id" AS "id"',
      ].join(' '),
    );
  });

  it('should compare every column of the pass at once, and not filter a table that has no deletedAt', () => {
    const statement = buildStoredComputedColumnsUpdateStatement({
      tableShape: buildTableShape({
        nameSingular: 'region',
        columnNames: ['id', 'rate', 'doubleRate', 'tripleRate'],
        overrides: { hasDeletedAtColumn: false },
      }),
      storedComputedColumnPass: {
        computedColumnShapes: [
          {
            columnName: 'doubleRate',
            sqlType: 'double precision',
            expression: '"record"."rate" * 2',
            dependencies: [{ alias: 'record', fieldMetadataId: 'region-rate' }],
          },
          {
            columnName: 'tripleRate',
            sqlType: 'double precision',
            expression: '"record"."rate" * 3',
            dependencies: [{ alias: 'record', fieldMetadataId: 'region-rate' }],
          },
        ],
        computedLookupShapes: [],
      },
      getTableShape: () => REGION_TABLE_SHAPE,
    });

    expect(statement).toContain(
      'SET "doubleRate" = "source"."doubleRate", "tripleRate" = "source"."tripleRate"',
    );
    expect(statement).toContain(
      'AND ("target"."doubleRate", "target"."tripleRate") IS DISTINCT FROM ("source"."doubleRate", "source"."tripleRate")',
    );
    expect(statement).not.toContain('"deletedAt"');
  });
});
