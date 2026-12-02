import { FieldMetadataType } from 'twenty-shared/types';

import {
  buildMutationStatement,
  type MutationStatementState,
} from 'src/engine/twenty-orm/sql/utils/build-mutation-statement.util';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const SCHEMA_NAME = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

const buildColumn = (columnName: string) => ({
  columnName,
  fieldMetadataId: `field-${columnName}`,
  fieldName: columnName,
  fieldMetadataType: FieldMetadataType.TEXT,
});

const personTableShape: WorkspaceTableShape = {
  objectMetadataId: 'person-object-id',
  nameSingular: 'person',
  schemaName: SCHEMA_NAME,
  tableName: 'person',
  columnShapeByColumnName: {
    id: buildColumn('id'),
    jobTitle: buildColumn('jobTitle'),
    deletedAt: buildColumn('deletedAt'),
  },
  columnNames: ['id', 'jobTitle', 'deletedAt'],
  relationShapeByFieldName: {},
  hasDeletedAtColumn: true,
};

const buildState = (
  overrides: Partial<MutationStatementState> = {},
): MutationStatementState => ({
  alias: 'person',
  tableShape: personTableShape,
  kind: 'update',
  setClauses: [{ columnName: 'jobTitle', valueExpression: ':jobTitle' }],
  whereClauses: [
    { operator: 'and', sql: '("person"."id" = :a)' },
    { operator: 'or', sql: '("person"."id" = :b)' },
  ],
  rowAccessConditions: ['"person"."ownerId" = :ownerId'],
  includeDeleted: false,
  returningColumns: [],
  ...overrides,
});

describe('buildMutationStatement', () => {
  it('should lock only the matching writable records in ID order for a per-record update', () => {
    expect(
      buildMutationStatement(
        buildState({
          setClauses: [
            {
              columnName: 'jobTitle',
              valueExpression: '"_recordValues"."jobTitle"',
            },
          ],
          recordValues: {
            columnNames: ['id', 'jobTitle'],
            parameterRows: [['recordId', 'title']],
          },
        }),
      ),
    ).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" SET "jobTitle" = "_recordValues"."jobTitle" ` +
        `FROM (SELECT "_recordValues".* FROM (VALUES (COALESCE(:recordId, (NULL::"${SCHEMA_NAME}"."person")."id"), COALESCE(:title, (NULL::"${SCHEMA_NAME}"."person")."jobTitle"))) AS "_recordValues" ("id", "jobTitle") ` +
        `JOIN "${SCHEMA_NAME}"."person" AS "person" ON "person"."id" = "_recordValues"."id" ` +
        'WHERE (("person"."id" = :a) OR ("person"."id" = :b)) AND ("person"."ownerId" = :ownerId) ' +
        'ORDER BY "person"."id" FOR NO KEY UPDATE OF "person") AS "_recordValues" ' +
        'WHERE "person"."id" = "_recordValues"."id"',
    );
  });

  it('should keep row access conditions outside a user OR chain on an update', () => {
    expect(buildMutationStatement(buildState())).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" SET "jobTitle" = :jobTitle ` +
        'WHERE (("person"."id" = :a) OR ("person"."id" = :b)) AND ("person"."ownerId" = :ownerId)',
    );
  });

  it('should keep row access conditions outside a user OR chain on a delete', () => {
    expect(
      buildMutationStatement(buildState({ kind: 'delete', setClauses: [] })),
    ).toBe(
      `DELETE FROM "${SCHEMA_NAME}"."person" AS "person" ` +
        'WHERE (("person"."id" = :a) OR ("person"."id" = :b)) AND ("person"."ownerId" = :ownerId)',
    );
  });

  it('should keep the live-row predicate outside the guarded expression on a soft delete', () => {
    expect(
      buildMutationStatement(
        buildState({
          kind: 'soft-delete',
          setClauses: [
            { columnName: 'deletedAt', valueExpression: 'CURRENT_TIMESTAMP' },
          ],
        }),
      ),
    ).toContain(
      'WHERE ((("person"."id" = :a) OR ("person"."id" = :b)) AND ("person"."ownerId" = :ownerId)) AND "person"."deletedAt" IS NULL',
    );
  });

  it('should render row access conditions alone when there is no user where', () => {
    expect(
      buildMutationStatement(
        buildState({ kind: 'delete', setClauses: [], whereClauses: [] }),
      ),
    ).toBe(
      `DELETE FROM "${SCHEMA_NAME}"."person" AS "person" ` +
        'WHERE ("person"."ownerId" = :ownerId)',
    );
  });

  it('should render a user OR chain unchanged when there is no row access condition', () => {
    expect(
      buildMutationStatement(
        buildState({ kind: 'delete', setClauses: [], rowAccessConditions: [] }),
      ),
    ).toBe(
      `DELETE FROM "${SCHEMA_NAME}"."person" AS "person" ` +
        'WHERE ("person"."id" = :a) OR ("person"."id" = :b)',
    );
  });
});
