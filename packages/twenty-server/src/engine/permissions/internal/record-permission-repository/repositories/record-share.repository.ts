/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { RecordPermissionQueryService } from 'src/engine/permissions/internal/record-permission-repository/services/record-permission-query.service';
import { type RecordShareCriteria } from 'src/engine/permissions/internal/record-permission-repository/types/record-share-criteria.type';
import { buildDeleteRecordSharesQueryOrThrow } from 'src/engine/permissions/internal/record-permission-repository/utils/build-delete-record-shares-query-or-throw.util';
import { buildFindRecordSharesQuery } from 'src/engine/permissions/internal/record-permission-repository/utils/build-find-record-shares-query.util';
import { buildInsertOwnerRecordSharesOfPrivateRecordsQuery } from 'src/engine/permissions/internal/record-permission-repository/utils/build-insert-owner-record-shares-of-private-records-query.util';
import { buildInsertRecordSharesQuery } from 'src/engine/permissions/internal/record-permission-repository/utils/build-insert-record-shares-query.util';
import { buildRecordShareTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-record-share-table-expression.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildWorkspaceTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-workspace-table-expression.util';
import { buildRecordShareLockKey } from 'src/engine/permissions/internal/record-share/utils/build-record-share-lock-key.util';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { type RecordShare } from 'src/engine/permissions/internal/record-share/types/record-share.type';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

@Injectable()
export class RecordShareRepository {
  constructor(
    private readonly recordPermissionQueryService: RecordPermissionQueryService,
  ) {}

  async lockRecordForSharingChange({
    workspaceId,
    flatObjectMetadata,
    recordId,
    transactionScope,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    recordId: string;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    await this.recordPermissionQueryService.execute({
      workspaceId,
      transactionScope,
      query: {
        sql: 'SELECT pg_advisory_xact_lock(hashtextextended(:lockKey, 0))',
        parameters: {
          lockKey: buildRecordShareLockKey({
            workspaceId,
            objectMetadataId: flatObjectMetadata.id,
            recordId,
          }),
        },
      },
    });
    await this.recordPermissionQueryService.execute({
      workspaceId,
      transactionScope,
      query: {
        sql: `SELECT "id" FROM ${buildWorkspaceTableExpression({
          workspaceId,
          tableName: computeObjectTargetTable(flatObjectMetadata),
        })} WHERE "id" = :recordId FOR UPDATE`,
        parameters: { recordId },
      },
    });
  }

  async findRecordShares({
    workspaceId,
    objectMetadataId,
    recordIds,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<RecordShare[]> {
    if (recordIds.length === 0) {
      return [];
    }

    return this.recordPermissionQueryService.execute<RecordShare>({
      workspaceId,
      transactionScope,
      query: buildFindRecordSharesQuery({
        recordShareTableExpression: buildRecordShareTableExpression({
          workspaceId,
        }),
        objectMetadataId,
        recordIds,
      }),
    });
  }

  async findRecordShareAccessLevelsByObjectMetadataId({
    workspaceId,
    principalIds,
  }: {
    workspaceId: string;
    principalIds: string[];
  }): Promise<Map<string, RecordShareAccessLevel[]>> {
    if (principalIds.length === 0) {
      return new Map();
    }

    const rows = await this.recordPermissionQueryService.execute<{
      objectMetadataId: string;
      accessLevel: RecordShareAccessLevel;
    }>({
      workspaceId,
      query: {
        sql: `SELECT DISTINCT "objectMetadataId", "accessLevel" FROM ${buildRecordShareTableExpression({ workspaceId })} WHERE "principalId" = ANY(:principalIds) AND "deletedAt" IS NULL`,
        parameters: { principalIds },
      },
    });

    return rows.reduce((accessLevelsByObjectMetadataId, row) => {
      accessLevelsByObjectMetadataId.set(row.objectMetadataId, [
        ...(accessLevelsByObjectMetadataId.get(row.objectMetadataId) ?? []),
        row.accessLevel,
      ]);

      return accessLevelsByObjectMetadataId;
    }, new Map<string, RecordShareAccessLevel[]>());
  }

  async insertRecordShares({
    workspaceId,
    recordShares,
    shouldIgnoreConflicts,
    transactionScope,
  }: {
    workspaceId: string;
    recordShares: RecordShareInput[];
    shouldIgnoreConflicts: boolean;
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<void> {
    if (recordShares.length === 0) {
      return;
    }

    await this.recordPermissionQueryService.execute({
      workspaceId,
      transactionScope,
      query: buildInsertRecordSharesQuery({
        recordShareTableExpression: buildRecordShareTableExpression({
          workspaceId,
        }),
        recordShares,
        shouldIgnoreConflicts,
      }),
    });
  }

  async deleteRecordShares({
    workspaceId,
    criteria,
    transactionScope,
  }: {
    workspaceId: string;
    criteria: RecordShareCriteria;
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<void> {
    if (criteria.recordIds?.length === 0) {
      return;
    }

    await this.recordPermissionQueryService.execute({
      workspaceId,
      transactionScope,
      query: buildDeleteRecordSharesQueryOrThrow({
        recordShareTableExpression: buildRecordShareTableExpression({
          workspaceId,
        }),
        criteria,
      }),
    });
  }

  async insertOwnerRecordSharesOfPrivateRecords({
    workspaceId,
    flatObjectMetadatas,
    creatorWorkspaceMemberId,
    granteeWorkspaceMemberId,
  }: {
    workspaceId: string;
    flatObjectMetadatas: FlatObjectMetadata[];
    creatorWorkspaceMemberId: string;
    granteeWorkspaceMemberId: string;
  }): Promise<void> {
    if (flatObjectMetadatas.length === 0) {
      return;
    }

    await this.recordPermissionQueryService.execute({
      workspaceId,
      query: buildInsertOwnerRecordSharesOfPrivateRecordsQuery({
        workspaceId,
        flatObjectMetadatas,
        creatorWorkspaceMemberId,
        granteeWorkspaceMemberId,
      }),
    });
  }

  async transferMemberRecordShares({
    workspaceId,
    objectMetadataIds,
    fromWorkspaceMemberId,
    toWorkspaceMemberId,
  }: {
    workspaceId: string;
    objectMetadataIds: string[];
    fromWorkspaceMemberId: string;
    toWorkspaceMemberId: string | undefined;
  }): Promise<void> {
    const recordShareTable = buildRecordShareTableExpression({ workspaceId });
    const parameters = {
      objectMetadataIds,
      fromWorkspaceMemberId,
      toWorkspaceMemberId,
      principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
      fullAccessLevel: RecordShareAccessLevel.FULL,
      rowCauses: [RecordShareRowCause.OWNER, RecordShareRowCause.MANUAL],
    };
    const isDepartingMemberShare = (alias: string) =>
      `${alias}."objectMetadataId" = ANY(:objectMetadataIds) AND ${alias}."principalType" = :principalType AND ${alias}."principalId" = :fromWorkspaceMemberId AND ${alias}."rowCause" = ANY(:rowCauses) AND ${alias}."deletedAt" IS NULL`;

    await this.recordPermissionQueryService.runInTransaction({
      workspaceId,
      work: async (transactionScope) => {
        if (isDefined(toWorkspaceMemberId)) {
          await this.recordPermissionQueryService.execute({
            workspaceId,
            transactionScope,
            query: {
              sql: `INSERT INTO ${recordShareTable} ("objectMetadataId", "recordId", "principalType", "principalId", "accessLevel", "rowCause", "sourceId")
                 SELECT departing."objectMetadataId", departing."recordId", departing."principalType", :toWorkspaceMemberId, departing."accessLevel", departing."rowCause", departing."sourceId"
                 FROM ${recordShareTable} AS departing
                 WHERE ${isDepartingMemberShare('departing')} AND departing."accessLevel" = :fullAccessLevel
                 ON CONFLICT DO NOTHING`,
              parameters,
            },
          });

          // The insert skips rows the successor already holds, so raise those
          await this.recordPermissionQueryService.execute({
            workspaceId,
            transactionScope,
            query: {
              sql: `UPDATE ${recordShareTable} AS successor
                 SET "accessLevel" = :fullAccessLevel, "updatedAt" = NOW()
                 FROM ${recordShareTable} AS departing
                 WHERE ${isDepartingMemberShare('departing')} AND departing."accessLevel" = :fullAccessLevel
                   AND successor."objectMetadataId" = departing."objectMetadataId"
                   AND successor."recordId" = departing."recordId"
                   AND successor."rowCause" = departing."rowCause"
                   AND successor."principalType" = :principalType
                   AND successor."principalId" = :toWorkspaceMemberId
                   AND successor."accessLevel" <> :fullAccessLevel
                   AND successor."deletedAt" IS NULL`,
              parameters,
            },
          });
        }

        await this.recordPermissionQueryService.execute({
          workspaceId,
          transactionScope,
          query: {
            sql: `DELETE FROM ${recordShareTable} AS departing WHERE ${isDepartingMemberShare('departing')}`,
            parameters,
          },
        });
      },
    });
  }
}
