/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';

import {
  type ObjectRecordsOperationType,
  type ObjectRecord,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { assertUpdatedColumnsAreEditableOrThrow } from 'src/engine/permissions/internal/field-access/utils/assert-updated-columns-are-editable-or-throw.util';
import { arePrincipalsRestrictedByRlsRule } from 'src/engine/permissions/internal/rls/utils/are-principals-restricted-by-rls-rule.util';
import { validateOperationIsPermittedOrThrow } from 'src/engine/permissions/internal/role/utils/validate-operation-is-permitted-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { RecordRuleReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-rule-read.repository';
import { RecordShareRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-share.repository';
import { PrivateRecordRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/private-record.repository';
import {
  type PermissionsMetadataMaps,
  type PermissionsAccessRequest,
  type RowAccessEvaluationContext,
  type RowAccessRecord,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { type ObjectOperationQuestion } from 'src/engine/permissions/internal/types/record-permissions-question.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { isObjectOperationDeniedToPrincipals } from 'src/engine/permissions/internal/combine/utils/is-object-operation-denied-to-principals.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { isObjectOperationDisabledToPrincipals } from 'src/engine/permissions/internal/role/utils/is-object-operation-disabled-to-principals.util';
import { canRelatedRecordPathExtendAccess } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import {
  RecordAccessService,
  type RecordOperationQuestion,
  type RecordsOperationQuestion,
} from 'src/engine/permissions/internal/record-access/services/record-access.service';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { type RecordPermissionsDTO } from 'src/engine/permissions/internal/record-permissions/dtos/record-permissions.dto';
import { isNonEmptyString } from '@sniptt/guards';
import { findAccessibleRecordIds } from 'src/engine/permissions/internal/combine/utils/find-accessible-record-ids.util';
import { type PrivateRecordState } from 'src/engine/permissions/internal/private-record/types/private-record-state.type';
import { type RecordShareGrant } from 'src/engine/permissions/internal/record-share/types/record-share-grant.type';
import { buildRecordReadRestrictions } from 'src/engine/permissions/internal/role/utils/build-record-read-restrictions.util';
import { findRelationTargetRecordIdsByObjectMetadataId } from 'src/engine/permissions/internal/rls/utils/find-relation-target-record-ids-by-object-metadata-id.util';
import { validateRlsPredicatesForRecords } from 'src/engine/permissions/internal/rls/utils/validate-rls-predicates-for-records.util';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';

@Injectable()
export class RecordPermissionsReadService {
  constructor(
    private readonly recordAccessService: RecordAccessService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly permissionsMetadataMapsService: PermissionsMetadataMapsService,
    private readonly recordRuleReadRepository: RecordRuleReadRepository,
    private readonly recordShareRepository: RecordShareRepository,
    private readonly privateRecordRepository: PrivateRecordRepository,
  ) {}

  async findRecordsPermissions({
    authContext,
    objectNameSingular,
    recordIds,
    transactionScope,
  }: {
    authContext: PermissionsAuthContext;
    objectNameSingular: string;
    recordIds: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<Map<string, RecordPermissionsDTO>> {
    const workspaceId = authContext.workspace.id;
    const { flatObjectMetadataMaps } =
      await this.permissionsMetadataMapsService.load({ workspaceId });
    const flatObjectMetadata = Object.values(
      flatObjectMetadataMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .find(({ nameSingular }) => nameSingular === objectNameSingular);

    if (!isDefined(flatObjectMetadata)) {
      return new Map();
    }

    if (authContext.type === 'system') {
      const [existingRecordIds] =
        await this.recordRuleReadRepository.findRecordIdsMatchingSQLConditions({
          workspaceId,
          flatObjectMetadata,
          recordIds,
          sqlConditions: [true],
          transactionScope,
        });

      return new Map(
        recordIds.map((recordId) => {
          const isExisting = existingRecordIds.has(recordId);

          return [
            recordId,
            {
              canRead: isExisting,
              canUpdate: isExisting,
              canDelete: isExisting,
              canSoftDelete: isExisting,
            },
          ];
        }),
      );
    }

    return this.recordAccessService.findRecordsPermissions({
      principals:
        await this.principalPermissionsReadService.resolvePermissionsPrincipals(
          { authContext },
        ),
      objectMetadataId: flatObjectMetadata.id,
      recordIds,
      transactionScope,
    });
  }

  async findObjectMetadataIdsWithReadableRecords({
    principals,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
  }): Promise<Set<string>> {
    const { flatObjectMetadataMaps } =
      await this.permissionsMetadataMapsService.loadForPrincipals({
        principals,
      });

    const objectMetadataIds = Object.values(
      flatObjectMetadataMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .map(({ id }) => id);

    const isReadableByObjectMetadataId = await Promise.all(
      objectMetadataIds.map((objectMetadataId) =>
        this.recordAccessService.canAccessSomeRecords({
          principals,
          objectMetadataId,
          operationType: 'read',
        }),
      ),
    );

    return new Set(
      objectMetadataIds.filter(
        (_objectMetadataId, index) => isReadableByObjectMetadataId[index],
      ),
    );
  }

  async canAccessSomeRecords(
    question: ObjectOperationQuestion,
  ): Promise<boolean> {
    return this.recordAccessService.canAccessSomeRecords(question);
  }

  async filterGrantedRecordIds(
    question: RecordsOperationQuestion,
  ): Promise<Set<string>> {
    return this.recordAccessService.findAccessibleRecordIds(question);
  }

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
  }: Omit<RecordOperationQuestion, 'operationType'>): Promise<boolean> {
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
  }: RecordOperationQuestion & {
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

  async buildReadRecordsAccessSQLCondition(
    question: Omit<RecordOperationQuestion, 'operationType'> & {
      tableAlias: string;
    },
  ): Promise<SQLCondition | boolean> {
    return this.recordAccessService.buildReadRecordsAccessSQLCondition(
      question,
    );
  }

  async buildWriteRecordsAccessSQLCondition(
    question: RecordOperationQuestion & {
      operationType: Exclude<ObjectRecordsOperationType, 'read'>;
      tableAlias: string;
    },
  ): Promise<SQLCondition | boolean> {
    return this.recordAccessService.buildWriteRecordsAccessSQLCondition(
      question,
    );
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
      !arePrincipalsRestrictedByRlsRule({
        computedRecordPermissions,
        flatObjectMetadata,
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

    if (
      canRelatedRecordPathExtendAccess({
        metadataMaps,
        flatObjectMetadata,
        operationType: 'update',
      })
    ) {
      return;
    }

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
      throw this.buildUpdatedRecordAccessLostException();
    }
  }

  async assertWrittenRecordsUpdatableOrThrow({
    principals,
    objectMetadataId,
    recordIds,
    transactionScope,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    objectMetadataId: string;
    recordIds: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const objectAccessRequest =
      await this.recordAccessService.findObjectAccessRequestOrThrow({
        principals,
        objectMetadataId,
        operationType: 'update',
      });

    if (
      !arePrincipalsRestrictedByRlsRule(objectAccessRequest) ||
      !canRelatedRecordPathExtendAccess(objectAccessRequest)
    ) {
      return;
    }

    const updatableRecordIds =
      await this.recordAccessService.findAccessibleRecordIds({
        principals,
        objectMetadataId,
        operationType: 'update',
        recordIds,
        transactionScope,
      });

    if (recordIds.some((recordId) => !updatableRecordIds.has(recordId))) {
      throw this.buildUpdatedRecordAccessLostException();
    }
  }

  private buildUpdatedRecordAccessLostException(): PermissionsException {
    return new PermissionsException(
      'Updated record does not satisfy row-level security constraints of your current role',
      PermissionsExceptionCode.RLS_VALIDATION_FAILED,
    );
  }

  private async assertRelationTargetRecordsReadableOrThrow({
    principals,
    metadataMaps,
    computedRecordPermissions,
    flatObjectMetadata,
    writtenColumns,
    transactionScope,
  }: Pick<
    PermissionsAccessRequest,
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
          this.recordShareRepository.findRecordShares({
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
      this.recordRuleReadRepository.findRelationJoinValues({
        ...args,
        workspaceId,
        transactionScope,
      });
  }
}
