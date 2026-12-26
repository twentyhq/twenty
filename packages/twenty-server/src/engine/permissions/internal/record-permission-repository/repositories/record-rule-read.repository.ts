/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceMemberRelationValueLookup } from 'src/engine/permissions/internal/record-permission-repository/types/workspace-member-relation-value-lookup.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { RecordPermissionQueryService } from 'src/engine/permissions/internal/record-permission-repository/services/record-permission-query.service';
import { buildWorkspaceTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-workspace-table-expression.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

type WorkspaceMemberRelationValueRow = {
  lookupIndex: number;
  workspaceMemberId: string;
  values: string[];
};

@Injectable()
export class RecordRuleReadRepository {
  constructor(
    private readonly recordPermissionQueryService: RecordPermissionQueryService,
  ) {}

  async findRecordIdsMatchingSQLConditions({
    workspaceId,
    flatObjectMetadata,
    recordIds,
    sqlConditions,
    transactionScope,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    recordIds: string[];
    sqlConditions: (SQLCondition | boolean)[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<Set<string>[]> {
    if (sqlConditions.every((sqlCondition) => sqlCondition === false)) {
      return sqlConditions.map(() => new Set());
    }

    const tableExpression = buildWorkspaceTableExpression({
      workspaceId,
      tableName: computeObjectTargetTable(flatObjectMetadata),
    });
    const tableAlias = escapeIdentifier(flatObjectMetadata.nameSingular);
    const sqlConditionColumns = sqlConditions.flatMap((sqlCondition, index) =>
      isObject(sqlCondition)
        ? [
            `CASE WHEN ${sqlCondition.sql} THEN TRUE ELSE FALSE END AS "matches_${index}"`,
          ]
        : [],
    );

    const rows = await this.recordPermissionQueryService.execute<
      { id: string } & Record<string, unknown>
    >({
      workspaceId,
      transactionScope,
      query: {
        sql: `SELECT ${[`${tableAlias}."id" AS "id"`, ...sqlConditionColumns].join(', ')} FROM ${tableExpression} AS ${tableAlias} WHERE ${tableAlias}."id" = ANY(:candidateRecordIds)`,
        parameters: {
          ...Object.assign(
            {},
            ...sqlConditions.map((sqlCondition) =>
              isObject(sqlCondition) ? sqlCondition.parameters : {},
            ),
          ),
          candidateRecordIds: recordIds,
        },
      },
    });

    return sqlConditions.map(
      (sqlCondition, index) =>
        new Set(
          rows
            .filter(
              (row) =>
                sqlCondition === true || row[`matches_${index}`] === true,
            )
            .map(({ id }) => id),
        ),
    );
  }

  async findRelationJoinValues({
    workspaceId,
    targetFlatObjectMetadata,
    targetColumnName,
    tableAlias,
    sqlCondition,
    joinValues,
    transactionScope,
  }: {
    workspaceId: string;
    targetFlatObjectMetadata: FlatObjectMetadata;
    targetColumnName: string;
    tableAlias: string;
    sqlCondition: SQLCondition | null;
    joinValues: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<string[]> {
    if (joinValues.length === 0) {
      return [];
    }

    const quotedTableAlias = escapeIdentifier(tableAlias);
    const quotedColumn = `${quotedTableAlias}.${escapeIdentifier(targetColumnName)}`;
    const rows = await this.recordPermissionQueryService.execute<{
      joinValue: string;
    }>({
      workspaceId,
      transactionScope,
      query: {
        sql: `SELECT DISTINCT ${quotedColumn} AS "joinValue"
          FROM ${buildWorkspaceTableExpression({
            workspaceId,
            tableName: computeObjectTargetTable(targetFlatObjectMetadata),
          })} AS ${quotedTableAlias}
          WHERE ${quotedColumn} = ANY(:joinValues)
            AND ${quotedTableAlias}."deletedAt" IS NULL
            ${isDefined(sqlCondition) ? `AND (${sqlCondition.sql})` : ''}`,
        parameters: { ...(sqlCondition?.parameters ?? {}), joinValues },
      },
    });

    return rows.map(({ joinValue }) => joinValue);
  }

  async findRecordIdsMatchingSQLCondition({
    workspaceId,
    flatObjectMetadata,
    recordIds,
    sqlCondition,
    transactionScope,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    recordIds: string[];
    sqlCondition: SQLCondition | true;
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<Set<string>> {
    const tableExpression = buildWorkspaceTableExpression({
      workspaceId,
      tableName: computeObjectTargetTable(flatObjectMetadata),
    });
    const tableAlias = escapeIdentifier(flatObjectMetadata.nameSingular);
    const sqlConditionClause = isObject(sqlCondition)
      ? ` AND (${sqlCondition.sql})`
      : '';

    const rows = await this.recordPermissionQueryService.execute<{
      id: string;
    }>({
      workspaceId,
      transactionScope,
      query: {
        sql: `SELECT ${tableAlias}."id" FROM ${tableExpression} AS ${tableAlias} WHERE ${tableAlias}."id" = ANY(:candidateRecordIds)${sqlConditionClause}`,
        parameters: {
          ...(isObject(sqlCondition) ? sqlCondition.parameters : {}),
          candidateRecordIds: recordIds,
        },
      },
    });

    return new Set(rows.map(({ id }) => id));
  }

  async findRecordIdsMatchingSQLConditionOnceUpdated({
    workspaceId,
    flatObjectMetadata,
    updates,
    sqlCondition,
    transactionScope,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    updates: { recordId: string; setColumns: Record<string, unknown> }[];
    sqlCondition: SQLCondition;
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<Set<string>> {
    const tableExpression = buildWorkspaceTableExpression({
      workspaceId,
      tableName: computeObjectTargetTable(flatObjectMetadata),
    });
    const tableAlias = escapeIdentifier(flatObjectMetadata.nameSingular);

    const rows = await this.recordPermissionQueryService.execute<{
      id: string;
    }>({
      workspaceId,
      transactionScope,
      query: {
        sql: `SELECT ${tableAlias}."id"
          FROM jsonb_to_recordset(CAST(:recordUpdates AS jsonb)) AS "record_update"("recordId" uuid, "setColumns" jsonb)
          JOIN ${tableExpression} AS "stored_record" ON "stored_record"."id" = "record_update"."recordId"
          CROSS JOIN LATERAL jsonb_populate_record("stored_record", "record_update"."setColumns") AS ${tableAlias}
          WHERE ${sqlCondition.sql}`,
        parameters: {
          ...sqlCondition.parameters,
          recordUpdates: JSON.stringify(updates),
        },
      },
    });

    return new Set(rows.map(({ id }) => id));
  }

  async findRelationValuesByWorkspaceMemberId({
    workspaceId,
    lookups,
  }: {
    workspaceId: string;
    lookups: WorkspaceMemberRelationValueLookup[];
  }): Promise<WorkspaceMemberRelationValueRow[]> {
    if (lookups.length === 0) {
      return [];
    }

    return this.recordPermissionQueryService.execute<WorkspaceMemberRelationValueRow>(
      {
        workspaceId,
        query: {
          sql: lookups
            .map((lookup, lookupIndex) => {
              const relatedValueColumn = `"related".${escapeIdentifier(lookup.valueColumnName)}`;
              const filterCondition = isDefined(lookup.filter)
                ? `AND CAST("related".${escapeIdentifier(lookup.filter.columnName)} AS text) = ANY(:filterValues${lookupIndex})`
                : '';

              return `SELECT ${lookupIndex} AS "lookupIndex", "member"."id" AS "workspaceMemberId", array_agg(DISTINCT CAST(${relatedValueColumn} AS text)) AS "values"
              FROM ${buildWorkspaceTableExpression({
                workspaceId,
                tableName: computeObjectTargetTable(
                  lookup.workspaceMemberFlatObjectMetadata,
                ),
              })} AS "member"
              JOIN ${buildWorkspaceTableExpression({
                workspaceId,
                tableName: computeObjectTargetTable(
                  lookup.relatedFlatObjectMetadata,
                ),
              })} AS "related"
                ON "related".${escapeIdentifier(lookup.relatedColumnName)} = "member".${escapeIdentifier(lookup.workspaceMemberColumnName)}
              WHERE "member"."deletedAt" IS NULL
                AND "related"."deletedAt" IS NULL
                AND ${relatedValueColumn} IS NOT NULL
                ${filterCondition}
              GROUP BY "member"."id"`;
            })
            .join(' UNION ALL '),
          parameters: Object.fromEntries(
            lookups.flatMap((lookup, lookupIndex) =>
              isDefined(lookup.filter)
                ? [[`filterValues${lookupIndex}`, lookup.filter.values]]
                : [],
            ),
          ),
        },
      },
    );
  }
}
