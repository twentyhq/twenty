/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import {
  type ObjectRecordsOperationType,
  type ObjectRecord,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { isNonEmptyString } from '@sniptt/guards';

import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { assertUpdatedColumnsAreEditableOrThrow } from 'src/engine/permissions/internal/field-access/utils/assert-updated-columns-are-editable-or-throw.util';
import { isMainRoleRestrictedByRlsRule } from 'src/engine/permissions/internal/rls/utils/is-main-role-restricted-by-rls-rule.util';
import { validateOperationIsPermittedOrThrow } from 'src/engine/permissions/internal/role/utils/validate-operation-is-permitted-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { AccessGroupReadService } from 'src/engine/permissions/internal/access-group/services/access-group-read.service';
import { resolveRecordsAccessSQLConditionStrategy } from 'src/engine/permissions/internal/access-group/utils/resolve-records-access-sql-condition-strategy.util';
import { RecordPermissionReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-permission-read.repository';
import { PrivateRecordRepository } from 'src/engine/permissions/internal/private-record/repositories/private-record.repository';
import { buildRecordShareTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-record-share-table-expression.util';
import {
  type PermissionsMetadataMaps,
  type PermissionsObjectAccessRequest,
  type RowAccessEvaluationContext,
  type RowAccessRecord,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { isObjectOperationDeniedToPrincipals } from 'src/engine/permissions/internal/combine/utils/is-object-operation-denied-to-principals.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { isObjectOperationDisabledToPrincipals } from 'src/engine/permissions/internal/role/utils/is-object-operation-disabled-to-principals.util';
import { areRecordIdsReadableByPrincipals } from 'src/engine/permissions/internal/role/utils/are-record-ids-readable-by-principals.util';
import { canRelatedRecordPathExtendAccess } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access.util';
import { type RelatedRecordPathUnreadableNestedField } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-path-unreadable-nested-fields.util';
import { buildRecordShareOrPrivateRecordAccessSQLCondition } from 'src/engine/permissions/internal/combine/utils/build-record-share-or-private-record-access-sql-condition.util';
import { combineSQLConditionOutcomesWithOr } from 'src/engine/permissions/internal/record-permission-repository/utils/combine-sql-condition-outcomes-with-or.util';
import { buildAccessSQLCondition } from 'src/engine/permissions/internal/combine/utils/build-access-sql-condition.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { findAccessibleRecordIds } from 'src/engine/permissions/internal/combine/utils/find-accessible-record-ids.util';
import { type PrivateRecordState } from 'src/engine/permissions/internal/private-record/types/private-record-state.type';
import { type RecordShareGrant } from 'src/engine/permissions/internal/record-share/types/record-share-grant.type';
import { findRelationTargetRecordIdsByObjectMetadataId } from 'src/engine/permissions/internal/rls/utils/find-relation-target-record-ids-by-object-metadata-id.util';
import { validateRlsPredicatesForRecords } from 'src/engine/permissions/internal/rls/utils/validate-rls-predicates-for-records.util';
import { buildRecordReadRestrictions } from 'src/engine/permissions/internal/role/utils/build-record-read-restrictions.util';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { RecordAccessService } from 'src/engine/permissions/internal/combine/services/record-access.service';
import { type PrincipalsObjectOperationQuestion } from 'src/engine/permissions/internal/types/record-permissions-question.type';

@Injectable()
export class RecordQueryPermissionsReadService {
  constructor(
    private readonly permissionsMetadataMapsService: PermissionsMetadataMapsService,
    private readonly recordPermissionReadRepository: RecordPermissionReadRepository,
    private readonly privateRecordRepository: PrivateRecordRepository,
    private readonly accessGroupReadService: AccessGroupReadService,
    private readonly metricsService: MetricsService,
    private readonly recordAccessService: RecordAccessService,
  ) {}

  async findRecordReadRestrictions({
    principals,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
  }): Promise<RecordReadRestrictions> {
    return buildRecordReadRestrictions({
      recordsPermissions:
        await this.permissionsMetadataMapsService.loadRecordsPermissionsForPrincipals(
          { principals },
        ),
    });
  }

  async isReadDisabled({
    principals,
    objectMetadataId,
  }: Omit<
    PrincipalsObjectOperationQuestion,
    'operationType'
  >): Promise<boolean> {
    return isObjectOperationDisabledToPrincipals(
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        principals,
        objectMetadataId,
        operationType: 'read',
      }),
    );
  }

  async assertCanRunOperationOrThrow({
    principals,
    objectMetadataId,
    operationType,
    selectedColumns,
    updatedColumns = [],
  }: PrincipalsObjectOperationQuestion & {
    selectedColumns: string[];
    updatedColumns?: string[];
  }): Promise<void> {
    const request =
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        principals,
        objectMetadataId,
        operationType,
      });
    const { flatObjectMetadata, metadataMaps, computedRecordPermissions } =
      request;

    if (isObjectOperationDisabledToPrincipals(request)) {
      throw new PermissionsException(
        `${PermissionsExceptionMessage.PERMISSION_DENIED}: records of "${flatObjectMetadata.nameSingular}" are not ${operationType === 'read' ? 'readable' : 'writable'} through the API`,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    if (isObjectOperationDeniedToPrincipals(request)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    validateOperationIsPermittedOrThrow({
      entityName: flatObjectMetadata.nameSingular,
      operationType,
      recordsPermissions: computedRecordPermissions,
      flatObjectMetadataMaps: metadataMaps.flatObjectMetadataMaps,
      flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
      objectIdByNameSingular: {
        [flatObjectMetadata.nameSingular]: flatObjectMetadata.id,
      },
      selectedColumns,
      updatedColumns,
    });
  }

  async buildReadRecordsAccessSQLCondition({
    tableAlias,
    ...question
  }: Omit<PrincipalsObjectOperationQuestion, 'operationType'> & {
    tableAlias: string;
  }): Promise<SQLCondition | boolean> {
    const objectAccessRequest =
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        ...question,
        operationType: 'read',
      });

    const [
      principalsAccessGroupCompactIds,
      principalsRelatedRecordPathAccessGroupCompactIds,
    ] = await Promise.all([
      this.findPrincipalsAccessGroupCompactIds(objectAccessRequest),
      this.accessGroupReadService.findPrincipalsRelatedRecordPathAccessGroupCompactIds(
        objectAccessRequest,
      ),
    ]);

    const sqlCondition = this.buildRecordsAccessSQLCondition({
      objectAccessRequest,
      tableAlias,
      principalsAccessGroupCompactIds,
      principalsRelatedRecordPathAccessGroupCompactIds,
    });
    const isAccessExtendedByRelatedRecordPath =
      canRelatedRecordPathExtendAccess(objectAccessRequest);

    this.metricsService.incrementCounterBy({
      key: MetricsKeys.RecordPermissionsReadAccessCondition,
      amount: 1,
      attributes: {
        strategy: resolveRecordsAccessSQLConditionStrategy(objectAccessRequest),
        related_record_path: isAccessExtendedByRelatedRecordPath,
      },
    });

    if (!isAccessExtendedByRelatedRecordPath) {
      return sqlCondition;
    }

    return combineSQLConditionOutcomesWithOr([
      sqlCondition,
      this.recordAccessService.buildRelatedRecordPathJoinSQLCondition({
        ...objectAccessRequest,
        tableAlias,
        isUncorrelated: true,
        buildEntrySQLCondition: (entry) =>
          entry.tableAlias !== tableAlias &&
          this.buildRecordShareOrCreatorEntrySQLCondition({
            ...objectAccessRequest,
            ...entry,
          }),
      }),
    ]);
  }

  async buildReadRecordsAccessSQLConditionsShowingSourceFields({
    tableAlias,
    sourceFields,
    ...question
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
    tableAlias: string;
    sourceFields: RelatedRecordPathUnreadableNestedField[];
  }): Promise<(SQLCondition | boolean)[]> {
    const objectAccessRequest =
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        ...question,
        operationType: 'read',
      });

    if (!canRelatedRecordPathExtendAccess(objectAccessRequest)) {
      return sourceFields.map(() => true);
    }

    const [
      principalsAccessGroupCompactIds,
      principalsRelatedRecordPathAccessGroupCompactIdsShowingFields,
    ] = await Promise.all([
      this.findPrincipalsAccessGroupCompactIds(objectAccessRequest),
      this.accessGroupReadService.findPrincipalsRelatedRecordPathAccessGroupCompactIdsShowingFields(
        { request: objectAccessRequest, sourceFields },
      ),
    ]);

    return principalsRelatedRecordPathAccessGroupCompactIdsShowingFields.map(
      (principalsRelatedRecordPathAccessGroupCompactIds) =>
        this.buildRecordsAccessSQLCondition({
          objectAccessRequest,
          tableAlias,
          principalsAccessGroupCompactIds,
          principalsRelatedRecordPathAccessGroupCompactIds,
        }),
    );
  }

  private async findPrincipalsAccessGroupCompactIds(
    objectAccessRequest: PermissionsObjectAccessRequest,
  ): Promise<number[] | undefined> {
    if (
      resolveRecordsAccessSQLConditionStrategy(objectAccessRequest) !==
      'accessGroups'
    ) {
      return undefined;
    }

    return this.accessGroupReadService.findPrincipalsAccessGroupCompactIds({
      principals: objectAccessRequest.principals,
      rlsWorkspaceMemberPredicates:
        objectAccessRequest.metadataMaps.rlsWorkspaceMemberPredicates,
      objectMetadataId: objectAccessRequest.flatObjectMetadata.id,
      operationType: 'read',
    });
  }

  async buildWriteRecordsAccessSQLCondition({
    tableAlias,
    ...question
  }: PrincipalsObjectOperationQuestion & {
    operationType: Exclude<ObjectRecordsOperationType, 'read'>;
    tableAlias: string;
  }): Promise<SQLCondition | boolean> {
    const objectAccessRequest =
      await this.recordAccessService.findObjectAccessRequestOrThrow(question);

    if (!canRelatedRecordPathExtendAccess(objectAccessRequest)) {
      return this.buildRecordsAccessSQLCondition({
        objectAccessRequest,
        tableAlias,
      });
    }

    return this.recordAccessService.buildSelectableRecordsSQLCondition({
      ...objectAccessRequest,
      tableAlias,
    });
  }

  private buildRecordsAccessSQLCondition({
    objectAccessRequest,
    tableAlias,
    principalsAccessGroupCompactIds,
    principalsRelatedRecordPathAccessGroupCompactIds,
  }: {
    objectAccessRequest: PermissionsObjectAccessRequest;
    tableAlias: string;
    principalsAccessGroupCompactIds?: number[];
    principalsRelatedRecordPathAccessGroupCompactIds?: number[];
  }): SQLCondition | boolean {
    return buildAccessSQLCondition({
      ...objectAccessRequest,
      tableAlias,
      recordShareTableExpression: buildRecordShareTableExpression({
        workspaceId: objectAccessRequest.principals.workspaceId,
      }),
      principalsAccessGroupCompactIds,
      principalsRelatedRecordPathAccessGroupCompactIds,
    });
  }

  async assertCreatedRecordsMatchRowLevelPermissionsOrThrow({
    principals,
    objectMetadataId,
    records,
    transactionScope,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
    records: ObjectRecord[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const { flatObjectMetadata, metadataMaps, computedRecordPermissions } =
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        principals,
        objectMetadataId,
        operationType: 'create',
      });

    await this.assertRelationTargetRecordsReadableOrThrow({
      principals,
      metadataMaps,
      computedRecordPermissions,
      flatObjectMetadata,
      writtenColumns: records,
      transactionScope,
    });

    await validateRlsPredicatesForRecords({
      records,
      objectMetadata: flatObjectMetadata,
      principals,
      metadataMaps,
      computedRecordPermissions,
      findRelationJoinValues: this.buildFindRelationJoinValues({
        workspaceId: principals.workspaceId,
        transactionScope,
      }),
    });
  }

  async assertUpdatesKeepRecordAccessOrThrow({
    principals,
    objectMetadataId,
    updates,
    formatRecords,
    transactionScope,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
    updates: {
      rawRecordBefore: ObjectRecord;
      setColumns: Record<string, unknown>;
    }[];
    formatRecords: (rawRecords: ObjectRecord[]) => ObjectRecord[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const { flatObjectMetadata, metadataMaps, computedRecordPermissions } =
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        principals,
        objectMetadataId,
        operationType: 'update',
      });

    await this.assertRelationTargetRecordsReadableOrThrow({
      principals,
      metadataMaps,
      computedRecordPermissions,
      flatObjectMetadata,
      writtenColumns: updates.map(({ rawRecordBefore, setColumns }) =>
        Object.fromEntries(
          Object.entries(setColumns).filter(
            ([columnName, value]) => value !== rawRecordBefore[columnName],
          ),
        ),
      ),
      transactionScope,
    });

    if (
      !isMainRoleRestrictedByRlsRule({
        principals,
        metadataMaps,
        objectMetadataId,
      })
    ) {
      return;
    }

    await assertUpdatedColumnsAreEditableOrThrow({
      principals,
      metadataMaps,
      computedRecordPermissions,
      flatObjectMetadata,
      updates,
      formatRecords,
      findRelationJoinValues: this.buildFindRelationJoinValues({
        workspaceId: principals.workspaceId,
        transactionScope,
      }),
    });

    const context = this.buildWriteRowAccessEvaluationContext({
      workspaceId: principals.workspaceId,
      flatObjectMetadata,
      flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
      recordIds: updates.map(({ rawRecordBefore }) =>
        String(rawRecordBefore.id),
      ),
      transactionScope,
    });
    const evaluate = (rawRecords: ObjectRecord[]) =>
      findAccessibleRecordIds({
        principals,
        metadataMaps,
        computedRecordPermissions,
        flatObjectMetadata,
        operationType: 'update',
        records: formatRecords(rawRecords).filter(
          (record): record is RowAccessRecord => isNonEmptyString(record.id),
        ),
        context,
      });

    const updatableRecordIdsBefore = await evaluate(
      updates.map(({ rawRecordBefore }) => rawRecordBefore),
    );
    const updatableRecordIdsAfter = await evaluate(
      updates
        .filter(({ rawRecordBefore }) =>
          updatableRecordIdsBefore.has(String(rawRecordBefore.id)),
        )
        .map(({ rawRecordBefore, setColumns }) => ({
          ...rawRecordBefore,
          ...setColumns,
        })),
    );

    if (
      [...updatableRecordIdsBefore].some(
        (id) => !updatableRecordIdsAfter.has(id),
      )
    ) {
      throw new PermissionsException(
        'Updated record does not satisfy row-level security constraints of your current role',
        PermissionsExceptionCode.RLS_VALIDATION_FAILED,
      );
    }
  }

  private async assertRelationTargetRecordsReadableOrThrow({
    principals,
    metadataMaps,
    computedRecordPermissions,
    flatObjectMetadata,
    writtenColumns,
    transactionScope,
  }: Pick<
    PermissionsObjectAccessRequest,
    | 'principals'
    | 'metadataMaps'
    | 'computedRecordPermissions'
    | 'flatObjectMetadata'
  > & {
    writtenColumns: Record<string, unknown>[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const relationTargetRecordIdsByObjectMetadataId =
      findRelationTargetRecordIdsByObjectMetadataId({
        flatObjectMetadata,
        flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
        writtenColumns,
      });

    for (const [
      relationTargetObjectMetadataId,
      relationTargetRecordIds,
    ] of relationTargetRecordIdsByObjectMetadataId) {
      const relationTargetFlatObjectMetadata =
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: relationTargetObjectMetadataId,
          flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
        });

      if (
        !isDefined(relationTargetFlatObjectMetadata) ||
        this.recordAccessService.buildSelectableRecordsSQLCondition({
          principals,
          metadataMaps,
          computedRecordPermissions,
          flatObjectMetadata: relationTargetFlatObjectMetadata,
          operationType: 'read',
        }) === true
      ) {
        continue;
      }

      const readableRecordIds =
        await this.recordAccessService.findAccessibleRecordIds({
          principals,
          objectMetadataId: relationTargetObjectMetadataId,
          operationType: 'read',
          recordIds: [...relationTargetRecordIds],
          transactionScope,
        });

      if (
        [...relationTargetRecordIds].some(
          (relationTargetRecordId) =>
            !readableRecordIds.has(relationTargetRecordId),
        )
      ) {
        throw new PermissionsException(
          'Relation target record is not readable by your current role',
          PermissionsExceptionCode.RLS_VALIDATION_FAILED,
        );
      }
    }
  }

  private buildRecordShareOrCreatorEntrySQLCondition({
    tableAlias,
    ...request
  }: PermissionsObjectAccessRequest & {
    tableAlias: string;
  }): SQLCondition | boolean {
    return (
      areRecordIdsReadableByPrincipals(request) &&
      buildRecordShareOrPrivateRecordAccessSQLCondition({
        ...request,
        tableAlias,
        recordShareTableExpression: buildRecordShareTableExpression({
          workspaceId: request.principals.workspaceId,
        }),
      })
    );
  }

  private buildWriteRowAccessEvaluationContext({
    workspaceId,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    recordIds,
    transactionScope,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: PermissionsMetadataMaps['flatFieldMetadataMaps'];
    recordIds: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): RowAccessEvaluationContext {
    const recordShareGrantsByObjectMetadataId = new Map<
      string,
      Promise<RecordShareGrant[]>
    >();
    let privateRecordStates:
      | Promise<Map<string, PrivateRecordState>>
      | undefined;

    return {
      shouldIgnoreSoftDeleteDefaultFilter: false,
      findRelationJoinValues: this.buildFindRelationJoinValues({
        workspaceId,
        transactionScope,
      }),
      fetchRecordShares: async ({
        objectMetadataId,
        recordIds: requestedRecordIds,
      }) => {
        const recordShareGrants =
          recordShareGrantsByObjectMetadataId.get(objectMetadataId) ??
          this.recordPermissionReadRepository.findRecordShares({
            workspaceId,
            objectMetadataId,
            recordIds,
            transactionScope,
          });

        recordShareGrantsByObjectMetadataId.set(
          objectMetadataId,
          recordShareGrants,
        );

        const requestedRecordIdSet = new Set(requestedRecordIds);

        return (await recordShareGrants).filter((recordShareGrant) =>
          requestedRecordIdSet.has(recordShareGrant.recordId),
        );
      },
      findPrivateRecordStates: async () =>
        (privateRecordStates ??=
          this.privateRecordRepository.findPrivateRecordStates({
            workspaceId,
            flatObjectMetadata,
            flatFieldMetadataMaps,
            recordIds,
            transactionScope,
          })),
    };
  }

  private buildFindRelationJoinValues({
    workspaceId,
    transactionScope,
  }: {
    workspaceId: string;
    transactionScope?: RecordPermissionTransactionScope;
  }): RowAccessEvaluationContext['findRelationJoinValues'] {
    return (args) =>
      this.recordPermissionReadRepository.findRelationJoinValues({
        ...args,
        workspaceId,
        transactionScope,
      });
  }
}
