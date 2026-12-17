/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type ObjectRecordsOperationType } from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
} from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { RecordPermissionReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-permission-read.repository';
import { arePrivateRecordsApplicable } from 'src/engine/permissions/internal/private-record/utils/are-private-records-applicable.util';
import { buildRecordShareTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-record-share-table-expression.util';
import {
  type PermissionsMetadataMaps,
  type PermissionsObjectAccessRequest,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import {
  type ObjectOperationQuestion,
  type PrincipalsObjectOperationQuestion,
  type RecordsOperationQuestion,
} from 'src/engine/permissions/internal/types/record-permissions-question.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { buildRolePermissionsPrincipals } from 'src/engine/permissions/internal/principal/utils/build-role-permissions-principals.util';
import { canAllRecordsAccessOperation } from 'src/engine/permissions/internal/all-records/utils/can-all-records-access-operation.util';
import { canRlsAccessOperation } from 'src/engine/permissions/internal/rls/utils/can-rls-access-operation.util';
import { canRelatedRecordPathExtendAccessToObject } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access-to-object.util';
import { areRecordIdsReadableByPrincipals } from 'src/engine/permissions/internal/role/utils/are-record-ids-readable-by-principals.util';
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

@Injectable()
export class RecordAccessService {
  constructor(
    private readonly permissionsMetadataMapsService: PermissionsMetadataMapsService,
    private readonly recordPermissionReadRepository: RecordPermissionReadRepository,
  ) {}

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

  async findAccessibleRecordIds({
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

    return this.recordPermissionReadRepository.findRecordIdsMatchingSQLCondition(
      {
        workspaceId: principals.workspaceId,
        flatObjectMetadata: request.flatObjectMetadata,
        recordIds: uniqueRecordIds,
        sqlCondition,
        transactionScope,
      },
    );
  }

  buildSelectableRecordsSQLCondition({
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

  buildRelatedRecordPathJoinSQLCondition({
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
      computeRecordPermissions: (narrowedMetadataMaps) =>
        getPermissionsPrincipalsRecordsPermissions({
          principals,
          metadataMaps: narrowedMetadataMaps,
        }),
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

  async findObjectAccessRequest({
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
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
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

  async findObjectAccessRequestOrThrow(
    question: PrincipalsObjectOperationQuestion,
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
}
