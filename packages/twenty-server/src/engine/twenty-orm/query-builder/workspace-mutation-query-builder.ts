import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  TwentyOrmException,
  TwentyOrmExceptionCode,
} from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';
import { type QueryExecutor } from 'src/engine/workspace-query-executor/types/query-executor.type';
import { MUTATION_RECORD_VALUES_ALIAS } from 'src/engine/twenty-orm/sql/constants/mutation-record-values-alias.constant';
import {
  buildColumnNameByResultAlias,
  createRowToEntityMapper,
  quoteColumn,
  type WhereClause,
} from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import { compileTwentyOrmStatement } from 'src/engine/twenty-orm/utils/compile-twenty-orm-statement.util';
import { serializeJsonbWriteValue } from 'src/engine/twenty-orm/sql/utils/serialize-jsonb-write-value.util';
import {
  buildMutationStatement,
  type MutationKind,
  type MutationRecordValuesSource,
  type SetClause,
} from 'src/engine/twenty-orm/sql/utils/build-mutation-statement.util';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

let mutationSetParameterSequence = 0;

const UPDATED_AT_COLUMN_NAME = 'updatedAt';
const DELETED_AT_COLUMN_NAME = 'deletedAt';

export type MutationQueryBuilderContext = {
  tableShape: WorkspaceTableShape;
  executor: QueryExecutor;
  formatResult: <T>(records: unknown) => T;
};

type MutationRecordValues = {
  id: string;
  setColumns: Record<string, unknown>;
};

export type MutationUpdateValues =
  | Record<string, unknown>
  | MutationRecordValues[];

export type MutationResult = {
  generatedMaps: ObjectRecord[];
};

export class WorkspaceMutationQueryBuilder {
  readonly alias: string;
  readonly tableShape: WorkspaceTableShape;

  private readonly context: MutationQueryBuilderContext;
  private readonly kind: MutationKind;
  private readonly whereClauses: WhereClause[];
  private readonly rowAccessConditions: string[];
  private readonly includeDeleted: boolean;
  private parameters: Record<string, unknown>;
  private updateValues: MutationUpdateValues = {};
  private returningColumns: string[] = [];

  constructor({
    alias,
    kind,
    context,
    whereClauses,
    rowAccessConditions,
    includeDeleted,
    parameters,
  }: {
    alias: string;
    kind: MutationKind;
    context: MutationQueryBuilderContext;
    whereClauses: WhereClause[];
    rowAccessConditions: string[];
    includeDeleted: boolean;
    parameters: Record<string, unknown>;
  }) {
    this.alias = alias;
    this.kind = kind;
    this.context = context;
    this.tableShape = context.tableShape;
    this.whereClauses = [...whereClauses];
    this.rowAccessConditions = [...rowAccessConditions];
    this.includeDeleted = includeDeleted;
    this.parameters = { ...parameters };
  }

  set(values: MutationUpdateValues): this {
    this.updateValues = values;

    return this;
  }

  returning(columns: string[]): this {
    this.returningColumns = columns;

    return this;
  }

  getQueryAndParameters(): [string, unknown[]] {
    const { sql, parameters } = this.buildStatement();
    const compiled = compileTwentyOrmStatement({ sql, parameters });

    return [compiled.text, compiled.values];
  }

  getQuery(): string {
    return this.buildStatement().sql;
  }

  async execute(): Promise<MutationResult> {
    const { sql, parameters } = this.buildStatement();
    const compiled = compileTwentyOrmStatement({ sql, parameters });
    const rows = await this.context.executor.execute(compiled);

    const columnNameByResultAlias = buildColumnNameByResultAlias(
      this.alias,
      this.returningColumns,
    );
    const mapRowToEntity = createRowToEntityMapper(columnNameByResultAlias);
    const entities = rows.map(mapRowToEntity);

    return {
      generatedMaps: this.context.formatResult(entities),
    };
  }

  private buildStatement(): {
    sql: string;
    parameters: Record<string, unknown>;
  } {
    const parameters = { ...this.parameters };
    const { setClauses, recordValues } = this.buildMutationValues(parameters);

    const sql = buildMutationStatement({
      alias: this.alias,
      tableShape: this.tableShape,
      kind: this.kind,
      setClauses,
      whereClauses: this.whereClauses,
      rowAccessConditions: this.rowAccessConditions,
      includeDeleted: this.includeDeleted,
      returningColumns: this.returningColumns,
      recordValues,
    });

    return { sql, parameters };
  }

  private bindColumnValueOrThrow({
    parameters,
    columnName,
    value,
  }: {
    parameters: Record<string, unknown>;
    columnName: string;
    value: unknown;
  }): string {
    if (typeof value === 'function') {
      throw new TwentyOrmException(
        `Function-valued updates are not supported on "${columnName}"`,
        TwentyOrmExceptionCode.UNSUPPORTED_OPERATION,
      );
    }

    let parameterName = `ormSet_${mutationSetParameterSequence++}`;

    while (parameterName in parameters) {
      parameterName = `ormSet_${mutationSetParameterSequence++}`;
    }

    parameters[parameterName] = serializeJsonbWriteValue(
      this.tableShape.columnShapeByColumnName[columnName],
      value,
    );

    return parameterName;
  }

  private bindRecordValuesOrThrow({
    records,
    parameters,
  }: {
    records: MutationRecordValues[];
    parameters: Record<string, unknown>;
  }): MutationRecordValuesSource {
    const [firstRecord] = records;

    if (!isDefined(firstRecord)) {
      throw new TwentyOrmException(
        `A per-record UPDATE on "${this.tableShape.nameSingular}" needs at least one record`,
        TwentyOrmExceptionCode.INVALID_QUERY,
      );
    }

    const updatedColumns = Object.keys(firstRecord.setColumns);
    const columnNames = ['id', ...updatedColumns];

    for (const columnName of columnNames) {
      this.assertColumnExists(columnName);
    }

    if (updatedColumns.includes('id')) {
      throw new TwentyOrmException(
        'A per-record UPDATE cannot change the matching id',
        TwentyOrmExceptionCode.INVALID_QUERY,
      );
    }

    const parameterRows = records.map(({ id, setColumns }) => {
      if (
        Object.keys(setColumns).length !== updatedColumns.length ||
        !updatedColumns.every((columnName) =>
          Object.prototype.hasOwnProperty.call(setColumns, columnName),
        )
      ) {
        throw new TwentyOrmException(
          'Every record in a per-record UPDATE must set the same columns',
          TwentyOrmExceptionCode.INVALID_QUERY,
        );
      }

      return columnNames.map((columnName) =>
        this.bindColumnValueOrThrow({
          parameters,
          columnName,
          value: columnName === 'id' ? id : setColumns[columnName],
        }),
      );
    });

    return { columnNames, parameterRows };
  }

  private buildMutationValues(parameters: Record<string, unknown>): {
    setClauses: SetClause[];
    recordValues?: MutationRecordValuesSource;
  } {
    if (this.kind === 'delete') {
      return { setClauses: [] };
    }

    if (this.kind === 'soft-delete' || this.kind === 'restore') {
      this.assertDeletedAtColumnExists();

      return {
        setClauses: this.withUpdatedAtMaintenance([
          {
            columnName: DELETED_AT_COLUMN_NAME,
            valueExpression:
              this.kind === 'soft-delete' ? 'CURRENT_TIMESTAMP' : 'NULL',
          },
        ]),
      };
    }

    if (Array.isArray(this.updateValues)) {
      const recordValues = this.bindRecordValuesOrThrow({
        records: this.updateValues,
        parameters,
      });
      const setClauses = recordValues.columnNames
        .slice(1)
        .map((columnName) => ({
          columnName,
          valueExpression: quoteColumn(
            MUTATION_RECORD_VALUES_ALIAS,
            columnName,
          ),
        }));

      return {
        recordValues,
        setClauses: this.withUpdatedAtMaintenance(setClauses),
      };
    }

    const setClauses = Object.entries(this.updateValues).map(
      ([columnName, value]) => {
        this.assertColumnExists(columnName);

        const parameterName = this.bindColumnValueOrThrow({
          parameters,
          columnName,
          value,
        });

        return { columnName, valueExpression: `:${parameterName}` };
      },
    );

    return { setClauses: this.withUpdatedAtMaintenance(setClauses) };
  }

  private withUpdatedAtMaintenance(setClauses: SetClause[]): SetClause[] {
    if (
      setClauses.some(
        ({ columnName }) => columnName === UPDATED_AT_COLUMN_NAME,
      ) ||
      !isDefined(
        this.tableShape.columnShapeByColumnName[UPDATED_AT_COLUMN_NAME],
      )
    ) {
      return setClauses;
    }

    return [
      ...setClauses,
      {
        columnName: UPDATED_AT_COLUMN_NAME,
        valueExpression: 'CURRENT_TIMESTAMP',
      },
    ];
  }

  private assertDeletedAtColumnExists(): void {
    if (!this.tableShape.hasDeletedAtColumn) {
      throw new TwentyOrmException(
        `"${this.tableShape.nameSingular}" has no "${DELETED_AT_COLUMN_NAME}" column, so it cannot be soft-deleted or restored`,
        TwentyOrmExceptionCode.UNSUPPORTED_OPERATION,
      );
    }
  }

  private assertColumnExists(columnName: string): void {
    if (!isDefined(this.tableShape.columnShapeByColumnName[columnName])) {
      throw new TwentyOrmException(
        `Column "${columnName}" does not exist on "${this.tableShape.nameSingular}"`,
        TwentyOrmExceptionCode.UNKNOWN_COLUMN,
      );
    }
  }
}
