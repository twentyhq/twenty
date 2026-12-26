/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import {
  type ObjectRecordsOperationType,
  type RecordShareAccessLevel,
  type ObjectRecord,
} from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
} from 'twenty-shared/utils';

import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { assertUpdatedColumnsAreEditableOrThrow } from 'src/engine/permissions/internal/field-access/utils/assert-updated-columns-are-editable-or-throw.util';
import { arePrincipalsRestrictedByRlsRule } from 'src/engine/permissions/internal/rls/utils/are-principals-restricted-by-rls-rule.util';
import { validateOperationIsPermittedOrThrow } from 'src/engine/permissions/internal/role/utils/validate-operation-is-permitted-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { AccessGroupReadService } from 'src/engine/permissions/internal/access-group/services/access-group-read.service';
import { resolveRecordsAccessSQLConditionStrategy } from 'src/engine/permissions/internal/access-group/utils/resolve-records-access-sql-condition-strategy.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { omitPermissionsUnableToReadField } from 'src/engine/permissions/internal/related-record-path/utils/omit-permissions-unable-to-read-field.util';
import { recomputePermissionsPrincipalsRecordsPermissionsOnObject } from 'src/engine/permissions/internal/role/utils/recompute-permissions-principals-records-permissions-on-object.util';
import { getPermissionsPrincipalsRoleIds } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-role-ids.util';
import { RecordRuleReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-rule-read.repository';
import { RecordShareRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-share.repository';
import { arePrivateRecordsApplicable } from 'src/engine/permissions/internal/private-record/utils/are-private-records-applicable.util';
import { PrivateRecordRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/private-record.repository';
import { buildRecordShareTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-record-share-table-expression.util';
import {
  type PermissionsMetadataMaps,
  type PermissionsObjectAccessRequest,
  type RowAccessEvaluationContext,
  type RowAccessRecord,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import {
  type ObjectOperationQuestion,
  type ObjectQuestion,
} from 'src/engine/permissions/internal/types/record-permissions-question.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { buildRolePermissionsPrincipals } from 'src/engine/permissions/internal/principal/utils/build-role-permissions-principals.util';
import { getPermissionsPrincipalsShareKeys } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-share-keys.util';
import { resolveRecordShareAccessRequirement } from 'src/engine/permissions/internal/record-share/utils/resolve-record-share-access-requirement.util';
import { isObjectOperationDeniedToPrincipals } from 'src/engine/permissions/internal/combine/utils/is-object-operation-denied-to-principals.util';
import { canAllRecordsAccessOperation } from 'src/engine/permissions/internal/all-records/utils/can-all-records-access-operation.util';
import { canRlsAccessOperation } from 'src/engine/permissions/internal/rls/utils/can-rls-access-operation.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { isObjectOperationDisabledToPrincipals } from 'src/engine/permissions/internal/role/utils/is-object-operation-disabled-to-principals.util';
import { canRelatedRecordPathExtendAccessToObject } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access-to-object.util';
import { areRecordIdsReadableByPrincipals } from 'src/engine/permissions/internal/role/utils/are-record-ids-readable-by-principals.util';
import { canRelatedRecordPathExtendAccess } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access.util';
import { findRelatedRecordPathsExtendingAccess } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-paths-extending-access.util';
import { canRelatedRecordPathExtendAccessToPrincipals } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access-to-principals.util';
import { type RelatedRecordPathUnreadableNestedField } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-path-unreadable-nested-fields.util';
import { buildRecordShareOrPrivateRecordAccessSQLCondition } from 'src/engine/permissions/internal/combine/utils/build-record-share-or-private-record-access-sql-condition.util';
import { combineSQLConditionOutcomesWithOr } from 'src/engine/permissions/internal/record-permission-repository/utils/combine-sql-condition-outcomes-with-or.util';
import {
  type BuildEntrySQLCondition,
  buildRelatedRecordPathJoinSQLCondition,
} from 'src/engine/permissions/internal/related-record-path/utils/build-related-record-path-join-sql-condition.util';
import { buildAccessSQLCondition } from 'src/engine/permissions/internal/combine/utils/build-access-sql-condition.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { type RecordPermissionsDTO } from 'src/engine/permissions/internal/record-permissions/dtos/record-permissions.dto';
import { isNonEmptyString, isObject } from '@sniptt/guards';
import { findAccessibleRecordIds } from 'src/engine/permissions/internal/combine/utils/find-accessible-record-ids.util';
import { type PrivateRecordState } from 'src/engine/permissions/internal/private-record/types/private-record-state.type';
import { type RecordShareGrant } from 'src/engine/permissions/internal/record-share/types/record-share-grant.type';
import { buildRecordReadRestrictions } from 'src/engine/permissions/internal/role/utils/build-record-read-restrictions.util';
import { findRelationTargetRecordIdsByObjectMetadataId } from 'src/engine/permissions/internal/rls/utils/find-relation-target-record-ids-by-object-metadata-id.util';
import { validateRlsPredicatesForRecords } from 'src/engine/permissions/internal/rls/utils/validate-rls-predicates-for-records.util';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';

type RecordOperationQuestion = {
  principals: PermissionsPrincipalsWithRolesContext;
  objectMetadataId: string;
  operationType: ObjectRecordsOperationType;
};

type RecordsQuestion = ObjectQuestion & {
  recordIds: string[];
  transactionScope?: RecordPermissionTransactionScope;
};

type RecordsOperationQuestion = RecordsQuestion & ObjectOperationQuestion;

@Injectable()
export class RecordPermissionsReadService {
  private readonly sharedAccessLevelsByPrincipals = new WeakMap<
    PermissionsPrincipalsWithRolesContext,
    Promise<Map<string, RecordShareAccessLevel[]>>
  >();

  constructor(
    private readonly permissionsMetadataMapsService: PermissionsMetadataMapsService,
    private readonly recordRuleReadRepository: RecordRuleReadRepository,
    private readonly recordShareRepository: RecordShareRepository,
    private readonly privateRecordRepository: PrivateRecordRepository,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly accessGroupReadService: AccessGroupReadService,
    private readonly metricsService: MetricsService,
  ) {}

  async findRecordsActions({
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
    const allowedRecordIds = await this.findGrantedRecordIdsByOperationType({
      authContext,
      objectNameSingular,
      recordIds,
      operationTypes: ['read', 'update', 'destroy', 'softDelete'],
      transactionScope,
    });
    const isGranted = (
      recordId: string,
      operationType: ObjectRecordsOperationType,
    ) => allowedRecordIds.get(operationType)?.has(recordId) ?? false;
    const isAllowed = (
      recordId: string,
      operationType: ObjectRecordsOperationType,
    ) => isGranted(recordId, 'read') && isGranted(recordId, operationType);

    return new Map(
      recordIds.map((recordId) => [
        recordId,
        {
          canRead: isGranted(recordId, 'read'),
          canUpdate: isAllowed(recordId, 'update'),
          canDelete: isAllowed(recordId, 'destroy'),
          canSoftDelete: isAllowed(recordId, 'softDelete'),
        },
      ]),
    );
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
        this.canAccessSomeRecords({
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

  async canAccessSomeRecords({
    principals,
    objectMetadataId,
    operationType,
  }: ObjectOperationQuestion): Promise<boolean> {
    const request = await this.findObjectAccessRequest({
      principals,
      objectMetadataId,
      operationType,
    });

    if (!isDefined(request)) {
      return false;
    }

    if (
      isObjectOperationDisabledToPrincipals(request) ||
      isObjectOperationDeniedToPrincipals(request)
    ) {
      return false;
    }

    if (
      canAllRecordsAccessOperation(request) ||
      canRlsAccessOperation(request) ||
      canRelatedRecordPathExtendAccessToPrincipals({ request })
    ) {
      return true;
    }

    const recordShareAccessRequirement =
      resolveRecordShareAccessRequirement(request);

    if (!isDefined(recordShareAccessRequirement)) {
      return false;
    }

    const sharedAccessLevels =
      (
        await this.findSharedAccessLevelsByObjectMetadataId(request.principals)
      ).get(request.flatObjectMetadata.id) ?? [];

    return sharedAccessLevels.some((accessLevel) =>
      recordShareAccessRequirement.accessLevels.includes(accessLevel),
    );
  }

  async canAllRecordsOrRlsAccessOperation(
    question: ObjectOperationQuestion,
  ): Promise<boolean> {
    const request = await this.findObjectAccessRequest(question);

    return (
      isDefined(request) &&
      (canAllRecordsAccessOperation(request) || canRlsAccessOperation(request))
    );
  }

  async filterRoleIdsWithoutReadAccess({
    workspaceId,
    roleIds,
    objectMetadataId,
  }: {
    workspaceId: string;
    roleIds: string[];
    objectMetadataId: string;
  }): Promise<Set<string>> {
    const metadataMaps = await this.permissionsMetadataMapsService.load({
      workspaceId,
    });

    return new Set(
      roleIds.filter(
        (roleId) =>
          !canAccessThroughAllRecordsOrRlsPermission({
            objectRecordsPermissions:
              getPermissionsPrincipalsRecordsPermissions({
                principals: buildRolePermissionsPrincipals({
                  workspaceId,
                  roleIds: [roleId],
                }),
                metadataMaps,
              }).objects[objectMetadataId],
            operationType: 'read',
          }),
      ),
    );
  }

  async canAccessRecords(question: RecordsOperationQuestion): Promise<boolean> {
    const grantedRecordIds = await this.findAccessibleRecordIds(question);

    return (
      question.recordIds.length > 0 &&
      question.recordIds.every((recordId) =>
        grantedRecordIds.has(recordId.toLowerCase()),
      )
    );
  }

  async filterGrantedRecordIds(
    request: RecordsOperationQuestion,
  ): Promise<Set<string>> {
    const readRequest = await this.findObjectAccessRequest({
      principals: request.principals,
      objectMetadataId: request.objectMetadataId,
      operationType: 'read',
    });

    if (!isDefined(readRequest)) {
      return new Set();
    }

    return this.findAccessibleRecordIds(request);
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
      await this.findObjectAccessRequestOrThrow({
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
    const request = await this.findObjectAccessRequestOrThrow({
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
  }: Omit<RecordOperationQuestion, 'operationType'> & {
    tableAlias: string;
  }): Promise<SQLCondition | boolean> {
    const objectAccessRequest = await this.findObjectAccessRequestOrThrow({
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
      this.buildRelatedRecordPathJoinSQLCondition({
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
    const objectAccessRequest = await this.findObjectAccessRequestOrThrow({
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
  }: RecordOperationQuestion & {
    operationType: Exclude<ObjectRecordsOperationType, 'read'>;
    tableAlias: string;
  }): Promise<SQLCondition | boolean> {
    const objectAccessRequest =
      await this.findObjectAccessRequestOrThrow(question);

    if (!canRelatedRecordPathExtendAccess(objectAccessRequest)) {
      return this.buildRecordsAccessSQLCondition({
        objectAccessRequest,
        tableAlias,
      });
    }

    return this.buildSelectableRecordsSQLCondition({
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
      await this.findObjectAccessRequestOrThrow({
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
      await this.findObjectAccessRequestOrThrow({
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
    const updatesOfUpdatableRecords = updates.filter(({ rawRecordBefore }) =>
      updatableRecordIdsBefore.has(String(rawRecordBefore.id)),
    );
    const updatableRecordIdsAfter = await evaluate(
      updatesOfUpdatableRecords.map(({ rawRecordBefore, setColumns }) => ({
        ...rawRecordBefore,
        ...setColumns,
      })),
    );
    const remainingUpdates = updatesOfUpdatableRecords.filter(
      ({ rawRecordBefore }) =>
        !updatableRecordIdsAfter.has(String(rawRecordBefore.id)),
    );

    if (remainingUpdates.length === 0) {
      return;
    }

    const recordIdsUpdatableThroughRelatedRecordPaths =
      await this.findRecordIdsUpdatableThroughRelatedRecordPathsOnceUpdated({
        objectAccessRequest: {
          principals,
          metadataMaps,
          computedRecordPermissions,
          flatObjectMetadata,
          operationType: 'update',
        },
        updates: remainingUpdates,
        transactionScope,
      });

    if (
      remainingUpdates.some(
        ({ rawRecordBefore }) =>
          !recordIdsUpdatableThroughRelatedRecordPaths.has(
            String(rawRecordBefore.id),
          ),
      )
    ) {
      throw new PermissionsException(
        'Updated record does not satisfy row-level security constraints of your current role',
        PermissionsExceptionCode.RLS_VALIDATION_FAILED,
      );
    }
  }

  private async findRecordIdsUpdatableThroughRelatedRecordPathsOnceUpdated({
    objectAccessRequest,
    updates,
    transactionScope,
  }: {
    objectAccessRequest: PermissionsObjectAccessRequest;
    updates: {
      rawRecordBefore: ObjectRecord;
      setColumns: Record<string, unknown>;
    }[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<Set<string>> {
    const { principals, flatObjectMetadata } = objectAccessRequest;
    const tableAlias = flatObjectMetadata.nameSingular;
    const sqlCondition = this.buildRelatedRecordPathJoinSQLCondition({
      ...objectAccessRequest,
      tableAlias,
      buildEntrySQLCondition: (entry) =>
        entry.tableAlias !== tableAlias &&
        this.buildEntrySQLCondition({ ...objectAccessRequest, ...entry }),
    });

    if (!isObject(sqlCondition)) {
      return new Set();
    }

    const pathColumnNames = new Set(
      findRelatedRecordPathsExtendingAccess(objectAccessRequest).flatMap(
        ({ hops }) => hops.slice(-1).map((hop) => hop.targetColumnName),
      ),
    );

    return this.recordRuleReadRepository.findRecordIdsMatchingSQLConditionOnceUpdated(
      {
        workspaceId: principals.workspaceId,
        flatObjectMetadata,
        updates: updates.map(({ rawRecordBefore, setColumns }) => ({
          recordId: rawRecordBefore.id,
          setColumns: Object.fromEntries(
            Object.entries(setColumns).filter(([columnName]) =>
              pathColumnNames.has(columnName),
            ),
          ),
        })),
        sqlCondition,
        transactionScope,
      },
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
      const relationTargetFlatObjectMetadata = this.findFlatObjectMetadata({
        metadataMaps,
        objectMetadataId: relationTargetObjectMetadataId,
      });

      if (
        !isDefined(relationTargetFlatObjectMetadata) ||
        this.buildSelectableRecordsSQLCondition({
          principals,
          metadataMaps,
          computedRecordPermissions,
          flatObjectMetadata: relationTargetFlatObjectMetadata,
          operationType: 'read',
        }) === true
      ) {
        continue;
      }

      const readableRecordIds = await this.findAccessibleRecordIds({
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

  private async findAccessibleRecordIds({
    principals,
    objectMetadataId,
    operationType,
    recordIds,
    transactionScope,
  }: RecordsOperationQuestion): Promise<Set<string>> {
    const uniqueRecordIds = [
      ...new Set(recordIds.map((recordId) => recordId.toLowerCase())),
    ];

    if (uniqueRecordIds.length === 0 || !isDefined(principals)) {
      return new Set();
    }

    const request = await this.findObjectAccessRequest({
      principals,
      objectMetadataId,
      operationType,
    });

    if (!isDefined(request)) {
      return new Set();
    }

    const sqlCondition = this.buildSelectableRecordsSQLCondition({
      principals: request.principals,
      metadataMaps: request.metadataMaps,
      computedRecordPermissions: request.computedRecordPermissions,
      flatObjectMetadata: request.flatObjectMetadata,
      operationType: request.operationType,
    });

    if (sqlCondition === false) {
      return new Set();
    }

    return this.recordRuleReadRepository.findRecordIdsMatchingSQLCondition({
      workspaceId: principals.workspaceId,
      flatObjectMetadata: request.flatObjectMetadata,
      recordIds: uniqueRecordIds,
      sqlCondition,
      transactionScope,
    });
  }

  private async findGrantedRecordIdsByOperationType({
    authContext,
    objectNameSingular,
    recordIds,
    operationTypes,
    transactionScope,
  }: {
    authContext: PermissionsAuthContext;
    objectNameSingular: string;
    recordIds: string[];
    operationTypes: ObjectRecordsOperationType[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<Map<ObjectRecordsOperationType, Set<string>>> {
    const workspaceId = authContext.workspace.id;
    const isSystem = authContext.type === 'system';
    const principals = isSystem
      ? undefined
      : await this.principalPermissionsReadService.resolvePermissionsPrincipals(
          {
            authContext,
          },
        );

    if (recordIds.length === 0 || (!isSystem && !isDefined(principals))) {
      return new Map();
    }

    const metadataMaps = isDefined(principals)
      ? await this.permissionsMetadataMapsService.loadForPrincipals({
          principals,
        })
      : await this.permissionsMetadataMapsService.load({ workspaceId });
    const computedRecordPermissions = isDefined(principals)
      ? await this.permissionsMetadataMapsService.loadRecordsPermissionsForPrincipals(
          { principals },
        )
      : undefined;
    const flatObjectMetadata = Object.values(
      metadataMaps.flatObjectMetadataMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .find(({ nameSingular }) => nameSingular === objectNameSingular);

    if (!isDefined(flatObjectMetadata)) {
      return new Map();
    }

    const sqlConditions = operationTypes.map((operationType) =>
      isDefined(principals) && isDefined(computedRecordPermissions)
        ? this.buildSelectableRecordsSQLCondition({
            principals,
            metadataMaps,
            computedRecordPermissions,
            flatObjectMetadata,
            operationType,
          })
        : true,
    );
    const recordIdsBySQLCondition =
      await this.recordRuleReadRepository.findRecordIdsMatchingSQLConditions({
        workspaceId,
        flatObjectMetadata,
        recordIds,
        sqlConditions,
        transactionScope,
      });

    return new Map(
      operationTypes.map((operationType, index) => [
        operationType,
        recordIdsBySQLCondition[index],
      ]),
    );
  }

  private buildSelectableRecordsSQLCondition({
    principals,
    metadataMaps,
    computedRecordPermissions,
    flatObjectMetadata,
    operationType,
    tableAlias = flatObjectMetadata.nameSingular,
  }: PermissionsObjectAccessRequest & {
    tableAlias?: string;
  }): SQLCondition | boolean {
    if (operationType === 'create') {
      return this.buildEntrySQLCondition({
        principals,
        metadataMaps,
        computedRecordPermissions,
        flatObjectMetadata,
        operationType,
        tableAlias,
      });
    }

    return this.buildRelatedRecordPathJoinSQLCondition({
      principals,
      metadataMaps,
      computedRecordPermissions,
      flatObjectMetadata,
      operationType,
      tableAlias,
      buildEntrySQLCondition: (entry) =>
        this.buildEntrySQLCondition({
          principals,
          operationType,
          ...entry,
        }),
    });
  }

  private buildRelatedRecordPathJoinSQLCondition({
    principals,
    metadataMaps,
    computedRecordPermissions,
    flatObjectMetadata,
    operationType,
    tableAlias,
    buildEntrySQLCondition,
    isUncorrelated,
  }: PermissionsObjectAccessRequest & {
    tableAlias: string;
    buildEntrySQLCondition: BuildEntrySQLCondition;
    isUncorrelated?: boolean;
  }): SQLCondition | boolean {
    return buildRelatedRecordPathJoinSQLCondition({
      workspaceId: principals.workspaceId,
      flatObjectMetadata,
      tableAlias,
      metadataMaps,
      computedRecordPermissions,
      narrowPermissionsToFieldReaders: ({
        objectMetadataId,
        fieldMetadataId,
      }) => {
        const narrowedMetadataMaps = omitPermissionsUnableToReadField({
          metadataMaps,
          roleIds: getPermissionsPrincipalsRoleIds(principals),
          objectMetadataId,
          fieldMetadataId,
        });

        return {
          metadataMaps: narrowedMetadataMaps,
          computedRecordPermissions:
            recomputePermissionsPrincipalsRecordsPermissionsOnObject({
              principals,
              metadataMaps: narrowedMetadataMaps,
              computedRecordPermissions,
              objectMetadataId,
            }),
        };
      },
      buildEntrySQLCondition,
      isUncorrelated,
      canRelatedRecordPathExtendAccessToObject: (reachedFlatObjectMetadata) =>
        canRelatedRecordPathExtendAccessToObject({
          principals,
          metadataMaps,
          computedRecordPermissions,
          flatObjectMetadata: reachedFlatObjectMetadata,
          operationType,
        }),
      arePrivateRecordsApplicable: (reachedFlatObjectMetadata) =>
        arePrivateRecordsApplicable({
          metadataMaps,
          flatObjectMetadata: reachedFlatObjectMetadata,
          operationType,
        }),
    });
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

  private buildEntrySQLCondition({
    principals,
    metadataMaps,
    computedRecordPermissions,
    flatObjectMetadata,
    operationType,
    tableAlias,
  }: {
    principals: PermissionsPrincipalsWithRolesContext;
    metadataMaps: PermissionsMetadataMaps;
    computedRecordPermissions: RoleRecordsPermissions;
    flatObjectMetadata: FlatObjectMetadata;
    operationType: ObjectRecordsOperationType;
    tableAlias: string;
  }): SQLCondition | boolean {
    if (
      !areRecordIdsReadableByPrincipals({
        principals,
        metadataMaps,
        computedRecordPermissions,
        flatObjectMetadata,
        operationType,
      })
    ) {
      return false;
    }

    return buildAccessSQLCondition({
      principals,
      metadataMaps,
      computedRecordPermissions,
      flatObjectMetadata,
      operationType,
      tableAlias,
      recordShareTableExpression: buildRecordShareTableExpression({
        workspaceId: principals.workspaceId,
      }),
    });
  }

  private async findObjectAccessRequest({
    principals,
    objectMetadataId,
    operationType,
  }: ObjectOperationQuestion): Promise<
    PermissionsObjectAccessRequest | undefined
  > {
    if (!isDefined(principals)) {
      return undefined;
    }

    const metadataMaps =
      await this.permissionsMetadataMapsService.loadForPrincipals({
        principals,
      });
    const flatObjectMetadata = this.findFlatObjectMetadata({
      metadataMaps,
      objectMetadataId,
    });

    if (!isDefined(flatObjectMetadata)) {
      return undefined;
    }

    return {
      principals,
      metadataMaps,
      computedRecordPermissions:
        await this.permissionsMetadataMapsService.loadRecordsPermissionsForPrincipals(
          { principals },
        ),
      flatObjectMetadata,
      operationType,
    };
  }

  private async findObjectAccessRequestOrThrow(
    question: RecordOperationQuestion,
  ): Promise<PermissionsObjectAccessRequest> {
    const request = await this.findObjectAccessRequest(question);

    if (!isDefined(request)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    return request;
  }

  private findFlatObjectMetadata({
    metadataMaps,
    objectMetadataId,
  }: {
    metadataMaps: PermissionsMetadataMaps;
    objectMetadataId: string;
  }): FlatObjectMetadata | undefined {
    return findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
    });
  }

  private findSharedAccessLevelsByObjectMetadataId(
    principals: PermissionsPrincipalsWithRolesContext,
  ): Promise<Map<string, RecordShareAccessLevel[]>> {
    const cachedSharedAccessLevels =
      this.sharedAccessLevelsByPrincipals.get(principals);

    if (isDefined(cachedSharedAccessLevels)) {
      return cachedSharedAccessLevels;
    }

    const sharedAccessLevels =
      this.recordShareRepository.findRecordShareAccessLevelsByObjectMetadataId({
        workspaceId: principals.workspaceId,
        principalIds: getPermissionsPrincipalsShareKeys(principals),
      });

    this.sharedAccessLevelsByPrincipals.set(principals, sharedAccessLevels);

    // A failed query must not fail every later question on these principals
    sharedAccessLevels.catch(() => {
      this.sharedAccessLevelsByPrincipals.delete(principals);
    });

    return sharedAccessLevels;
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
