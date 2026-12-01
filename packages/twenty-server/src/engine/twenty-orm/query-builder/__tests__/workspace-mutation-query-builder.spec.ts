import { FieldMetadataType } from 'twenty-shared/types';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';
import { TwentyOrmException } from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';
import { type CompiledStatement } from 'src/engine/workspace-query-executor/utils/compile-named-parameters.util';
import { WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';
import { NO_RECORD_READ_RESTRICTIONS } from 'src/engine/permissions/constants/no-record-read-restrictions.constant';

const SCHEMA_NAME = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

const buildColumn = (
  columnName: string,
  compositeParentFieldName?: string,
) => ({
  columnName,
  fieldMetadataId: `field-${columnName}`,
  fieldName: compositeParentFieldName ?? columnName,
  fieldMetadataType: FieldMetadataType.TEXT,
  ...(compositeParentFieldName !== undefined
    ? { compositeParentFieldName }
    : {}),
});

const companyTableShape: WorkspaceTableShape = {
  objectMetadataId: 'company-object-id',
  nameSingular: 'company',
  schemaName: SCHEMA_NAME,
  tableName: 'company',
  columnShapeByColumnName: {
    id: buildColumn('id'),
    deletedAt: buildColumn('deletedAt'),
  },
  columnNames: ['id', 'deletedAt'],
  relationShapeByFieldName: {},
  hasDeletedAtColumn: true,
};

const personTableShape: WorkspaceTableShape = {
  objectMetadataId: 'person-object-id',
  nameSingular: 'person',
  schemaName: SCHEMA_NAME,
  tableName: 'person',
  columnShapeByColumnName: {
    id: buildColumn('id'),
    nameFirstName: buildColumn('nameFirstName', 'name'),
    jobTitle: buildColumn('jobTitle'),
    data: {
      ...buildColumn('data'),
      fieldMetadataType: FieldMetadataType.RAW_JSON,
    },
    companyId: buildColumn('companyId'),
    updatedAt: buildColumn('updatedAt'),
    deletedAt: buildColumn('deletedAt'),
  },
  columnNames: [
    'id',
    'nameFirstName',
    'jobTitle',
    'data',
    'companyId',
    'updatedAt',
    'deletedAt',
  ],
  relationShapeByFieldName: {
    company: {
      fieldName: 'company',
      fieldMetadataId: 'field-company',
      relationType: RelationType.MANY_TO_ONE,
      targetObjectMetadataId: 'company-object-id',
      targetFieldMetadataId: 'field-people',
      joinColumnName: 'companyId',
    },
  },
  hasDeletedAtColumn: true,
};

const buildBuilders = ({
  rows = [],
}: { rows?: Record<string, unknown>[] } = {}) => {
  const executedStatements: CompiledStatement[] = [];

  const selectQueryBuilder = new WorkspaceSelectQueryBuilder('person', {
    tableShape: personTableShape,
    executor: {
      execute: async (statement) => {
        executedStatements.push(statement);

        return rows;
      },
    },
    recordReadRestrictions: NO_RECORD_READ_RESTRICTIONS,
    tableShapeByObjectMetadataId: () => companyTableShape,
    onBeforeExecute: () => undefined,
    formatResult: (records) => records as never,
  });

  return { selectQueryBuilder, executedStatements };
};

describe('WorkspaceMutationQueryBuilder', () => {
  it('should build a soft delete that stamps deletedAt and updatedAt on live rows only', () => {
    const { selectQueryBuilder } = buildBuilders();

    const mutationQueryBuilder =
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" IN (:...ids)', {
          ids: ['id-1', 'id-2'],
        }),
        'soft-delete',
      ).returning(['id', 'nameFirstName']);

    expect(mutationQueryBuilder.getQuery()).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "deletedAt" = CURRENT_TIMESTAMP, "updatedAt" = CURRENT_TIMESTAMP ' +
        'WHERE (("person"."id" IN (:...ids))) AND "person"."deletedAt" IS NULL ' +
        'RETURNING "person"."id" AS "person_id", "person"."nameFirstName" AS "person_nameFirstName"',
    );
  });

  it('should let a soft delete reach rows already in the trash only after withDeleted', () => {
    const { selectQueryBuilder } = buildBuilders();

    const mutationQueryBuilder =
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder
          .where('"person"."id" IN (:...ids)', {
            ids: ['id-1', 'id-2'],
          })
          .withDeleted(),
        'soft-delete',
      );

    expect(mutationQueryBuilder.getQuery()).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "deletedAt" = CURRENT_TIMESTAMP, "updatedAt" = CURRENT_TIMESTAMP ' +
        'WHERE ("person"."id" IN (:...ids))',
    );
  });

  it('should build a restore that clears deletedAt and stamps updatedAt', () => {
    const { selectQueryBuilder } = buildBuilders();

    const mutationQueryBuilder =
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" IN (:...ids)', {
          ids: ['id-1'],
        }),
        'restore',
      ).returning(['id']);

    expect(mutationQueryBuilder.getQuery()).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "deletedAt" = NULL, "updatedAt" = CURRENT_TIMESTAMP ' +
        'WHERE ("person"."id" IN (:...ids)) ' +
        'RETURNING "person"."id" AS "person_id"',
    );
  });

  it('should build a hard delete with no SET clause', () => {
    const { selectQueryBuilder } = buildBuilders();

    const mutationQueryBuilder =
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" IN (:...ids)', {
          ids: ['id-1'],
        }),
        'delete',
      ).returning(['id']);

    expect(mutationQueryBuilder.getQuery()).toBe(
      `DELETE FROM "${SCHEMA_NAME}"."person" AS "person" ` +
        'WHERE ("person"."id" IN (:...ids)) ' +
        'RETURNING "person"."id" AS "person_id"',
    );
  });

  it('should build an update that binds set values and appends updatedAt maintenance', () => {
    const { selectQueryBuilder } = buildBuilders();

    const [sql, values] = WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder.where('"person"."id" IN (:...ids)', { ids: ['id-1'] }),
      'update',
    )
      .set({ jobTitle: 'Tech Lead' })
      .returning(['id', 'jobTitle'])
      .getQueryAndParameters();

    expect(sql).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "jobTitle" = $1, "updatedAt" = CURRENT_TIMESTAMP ' +
        'WHERE ("person"."id" IN ($2)) ' +
        'RETURNING "person"."id" AS "person_id", "person"."jobTitle" AS "person_jobTitle"',
    );
    expect(values).toEqual(['Tech Lead', 'id-1']);
  });

  it('should not append updatedAt maintenance when the caller sets updatedAt itself', () => {
    const { selectQueryBuilder } = buildBuilders();

    const [sql, values] = WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
      'update',
    )
      .set({ jobTitle: 'Tech Lead', updatedAt: null })
      .returning(['id'])
      .getQueryAndParameters();

    expect(sql).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "jobTitle" = $1, "updatedAt" = $2 ' +
        'WHERE ("person"."id" = $3) ' +
        'RETURNING "person"."id" AS "person_id"',
    );
    expect(values).toEqual(['Tech Lead', null, 'id-1']);
  });

  it('should bind per-record values using the physical column types', () => {
    const { selectQueryBuilder } = buildBuilders();

    const [sql, values] = WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder.where('"person"."id" IN (:...ids)', {
        ids: ['id-1', 'id-2'],
      }),
      'update',
    )
      .set([
        { id: 'id-1', setColumns: { jobTitle: 'Tech Lead' } },
        { id: 'id-2', setColumns: { jobTitle: null } },
      ])
      .returning(['id'])
      .getQueryAndParameters();

    expect(sql).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "jobTitle" = "_recordValues"."jobTitle", "updatedAt" = CURRENT_TIMESTAMP ' +
        `FROM (SELECT "_recordValues".* FROM (VALUES (COALESCE($1, (NULL::"${SCHEMA_NAME}"."person")."id"), COALESCE($2, (NULL::"${SCHEMA_NAME}"."person")."jobTitle")), ($3, $4)) AS "_recordValues" ("id", "jobTitle") ` +
        `JOIN "${SCHEMA_NAME}"."person" AS "person" ON "person"."id" = "_recordValues"."id" ` +
        'WHERE ("person"."id" IN ($5, $6)) ' +
        'ORDER BY "person"."id" FOR NO KEY UPDATE OF "person") AS "_recordValues" ' +
        'WHERE "person"."id" = "_recordValues"."id" ' +
        'RETURNING "person"."id" AS "person_id"',
    );
    expect(values).toEqual(['id-1', 'Tech Lead', 'id-2', null, 'id-1', 'id-2']);
  });

  it('should preserve JSON null and SQL NULL across different key orders', () => {
    const { selectQueryBuilder } = buildBuilders();
    const [, values] = WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder,
      'update',
    )
      .set([
        { id: 'id-1', setColumns: { data: Infinity, jobTitle: 'A' } },
        { id: 'id-2', setColumns: { jobTitle: 'B', data: null } },
      ])
      .getQueryAndParameters();

    expect(values).toEqual(['id-1', 'null', 'A', 'id-2', null, 'B']);
  });

  it('should use the last set operation when a builder is reused', () => {
    const { selectQueryBuilder } = buildBuilders();
    const update = WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
      'update',
    );
    update.set([{ id: 'id-1', setColumns: { jobTitle: 'Old' } }]);

    const [sql, values] = update
      .set({ jobTitle: 'New' })
      .getQueryAndParameters();

    expect(sql).not.toContain('VALUES');
    expect(values).toEqual(['New', 'id-1']);
  });

  it('should reject a per-record update when a later row sets different columns', () => {
    const { selectQueryBuilder } = buildBuilders();

    expect(() =>
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder,
        'update',
      )
        .set([
          { id: 'id-1', setColumns: { jobTitle: null } },
          { id: 'id-2', setColumns: { companyId: null } },
        ])
        .getQuery(),
    ).toThrow('must set the same columns');
  });

  it('should reject a per-record update carrying no records', () => {
    const { selectQueryBuilder } = buildBuilders();

    expect(() =>
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
        'update',
      )
        .set([])
        .getQueryAndParameters(),
    ).toThrow(TwentyOrmException);
  });

  it('should return formatted rows from execute', async () => {
    const { selectQueryBuilder, executedStatements } = buildBuilders({
      rows: [{ person_id: 'id-1' }, { person_id: 'id-2' }],
    });

    const result = await WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder.where('"person"."id" IN (:...ids)', {
        ids: ['id-1', 'id-2'],
      }),
      'soft-delete',
    )
      .returning(['id'])
      .execute();

    expect(result.generatedMaps).toEqual([{ id: 'id-1' }, { id: 'id-2' }]);
    expect(executedStatements).toHaveLength(1);
    expect(executedStatements[0].values).toEqual(['id-1', 'id-2']);
  });

  it('should not overwrite a where parameter that collides with a set parameter name', () => {
    const { selectQueryBuilder } = buildBuilders();

    const [, values] = WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
      selectQueryBuilder.where('"person"."id" = :ormSet_0', {
        ormSet_0: 'id-1',
      }),
      'update',
    )
      .set({ jobTitle: 'Tech Lead' })
      .returning(['id'])
      .getQueryAndParameters();

    expect(values).toContain('id-1');
    expect(values).toContain('Tech Lead');
  });

  it('should reject a soft delete on a table without a deletedAt column', () => {
    const shapeWithoutDeletedAt: WorkspaceTableShape = {
      ...personTableShape,
      columnShapeByColumnName: {
        id: buildColumn('id'),
        updatedAt: buildColumn('updatedAt'),
      },
      columnNames: ['id', 'updatedAt'],
      hasDeletedAtColumn: false,
    };

    const selectQueryBuilder = new WorkspaceSelectQueryBuilder('person', {
      tableShape: shapeWithoutDeletedAt,
      executor: { execute: async () => [] },
      recordReadRestrictions: NO_RECORD_READ_RESTRICTIONS,
      tableShapeByObjectMetadataId: () => companyTableShape,
      onBeforeExecute: () => undefined,
      formatResult: (records) => records as never,
    });

    expect(() =>
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
        'soft-delete',
      )
        .returning(['id'])
        .getQuery(),
    ).toThrow(TwentyOrmException);
  });

  it('should reject setting a column that does not exist', () => {
    const { selectQueryBuilder } = buildBuilders();

    expect(() =>
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
        'update',
      )
        .set({ missingColumn: 'x' })
        .returning(['id'])
        .getQuery(),
    ).toThrow(TwentyOrmException);
  });

  it('should bump only updatedAt for an update carrying no columns', () => {
    const { selectQueryBuilder } = buildBuilders();

    expect(
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
        'update',
      )
        .returning(['id'])
        .getQuery(),
    ).toBe(
      `UPDATE "${SCHEMA_NAME}"."person" AS "person" ` +
        'SET "updatedAt" = CURRENT_TIMESTAMP ' +
        'WHERE ("person"."id" = :id) ' +
        'RETURNING "person"."id" AS "person_id"',
    );
  });

  it('should reject an update that would emit no SET clause', () => {
    const shapeWithoutUpdatedAt: WorkspaceTableShape = {
      ...personTableShape,
      columnShapeByColumnName: {
        id: buildColumn('id'),
        deletedAt: buildColumn('deletedAt'),
      },
      columnNames: ['id', 'deletedAt'],
    };

    const selectQueryBuilder = new WorkspaceSelectQueryBuilder('person', {
      tableShape: shapeWithoutUpdatedAt,
      executor: { execute: async () => [] },
      recordReadRestrictions: NO_RECORD_READ_RESTRICTIONS,
      tableShapeByObjectMetadataId: () => companyTableShape,
      onBeforeExecute: () => undefined,
      formatResult: (records) => records as never,
    });

    expect(() =>
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder.where('"person"."id" = :id', { id: 'id-1' }),
        'update',
      )
        .returning(['id'])
        .getQuery(),
    ).toThrow(TwentyOrmException);
  });

  it('should refuse to morph a query that carries a relation join', () => {
    const { selectQueryBuilder } = buildBuilders();

    selectQueryBuilder.leftJoin('person.company', 'company');

    expect(() =>
      WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
        selectQueryBuilder,
        'soft-delete',
      ),
    ).toThrow(TwentyOrmException);
  });
});
