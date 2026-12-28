/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NotFoundError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { isPrivateRecordsEnabled } from 'src/engine/permissions/internal/private-record/utils/is-private-records-enabled.util';
import { RecordShareRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-share.repository';
import { hasCreatedByField } from 'src/engine/permissions/internal/record-permission-repository/utils/has-created-by-field.util';
import { type RecordSharingDTO } from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';
import { RecordSharingChangeService } from 'src/engine/permissions/internal/record-share/services/record-sharing-change.service';
import { type RecordSharingArgs } from 'src/engine/permissions/internal/record-share/types/record-sharing-args.type';
import { type RecordSharingChange } from 'src/engine/permissions/internal/record-share/types/record-sharing-change.type';
import { isRecordSharingEnabled } from 'src/engine/permissions/record-share/utils/is-record-sharing-enabled.util';
import { temporaryExcludePermissionStorageObject } from 'src/engine/permissions/utils/temporary-exclude-permission-storage-object.util';
import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { PrivateRecordRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/private-record.repository';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class PrivateRecordWriteService {
  constructor(
    private readonly privateRecordRepository: PrivateRecordRepository,
    private readonly recordShareRepository: RecordShareRepository,
    private readonly recordSharingChangeService: RecordSharingChangeService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordAccessGroupWriteService: RecordAccessGroupWriteService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
  ) {}

  async setRecordPrivacy(
    args: RecordSharingArgs & { isPrivate: boolean },
  ): Promise<RecordSharingDTO> {
    return this.recordSharingChangeService.runChange({
      args: {
        ...args,
        principals:
          await this.principalPermissionsReadService.resolvePermissionsPrincipals(
            { authContext: args.authContext },
          ),
      },
      write: (change) => this.writeRecordPrivacy({ ...change, args }),
      isChangeEnabled: isPrivateRecordsEnabled,
    });
  }

  async setRecordsPrivacyWithoutPermissionCheck({
    workspaceId,
    objectMetadataId,
    recordIds,
    isPrivate,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    isPrivate: boolean;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.OBJECT_METADATA_NOT_FOUND,
        PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
      );
    }

    await this.privateRecordRepository.setRecordsPrivate({
      workspaceId,
      flatObjectMetadata,
      recordIds,
      isPrivate,
      transactionScope,
    });

    await this.recordAccessGroupWriteService.recomputeAfterAccessGroupChanged({
      workspaceId,
      objectMetadataId,
      recordIds,
      transactionScope,
    });
  }

  async grantPrivateRecordsToSuccessor({
    workspaceId,
    removedWorkspaceMemberId,
    successorWorkspaceMemberId,
  }: {
    workspaceId: string;
    removedWorkspaceMemberId: string;
    successorWorkspaceMemberId: string;
  }): Promise<void> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    // Nobody passes the creator check of a removed member's private records, admins included
    await this.recordShareRepository.insertOwnerRecordSharesOfPrivateRecords({
      workspaceId,
      flatObjectMetadatas: Object.values(
        flatObjectMetadataMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter(
          (flatObjectMetadata) =>
            !temporaryExcludePermissionStorageObject(flatObjectMetadata) &&
            hasCreatedByField({ flatObjectMetadata, flatFieldMetadataMaps }),
        ),
      creatorWorkspaceMemberId: removedWorkspaceMemberId,
      granteeWorkspaceMemberId: successorWorkspaceMemberId,
    });
  }

  private async writeRecordPrivacy({
    workspaceId,
    transactionScope,
    flatObjectMetadata,
    featureFlagsMap,
    creatorWorkspaceMemberId,
    args,
  }: RecordSharingChange & {
    args: RecordSharingArgs & { isPrivate: boolean };
  }): Promise<void> {
    const { isPrivate } = args;

    if (
      isPrivate &&
      !isRecordSharingEnabled({ featureFlagsMap }) &&
      args.authContext.workspaceMemberId !== creatorWorkspaceMemberId
    ) {
      throw new NotFoundError('Record not found', {
        userFriendlyMessage: msg`Record not found`,
      });
    }

    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    await this.setRecordsPrivacyWithoutPermissionCheck({
      workspaceId,
      objectMetadataId: flatObjectMetadata.id,
      recordIds: [args.recordId],
      isPrivate,
      transactionScope,
    });

    if (!isPrivate) {
      if (!hasCreatedByField({ flatObjectMetadata, flatFieldMetadataMaps })) {
        return;
      }

      await this.recordShareRepository.deleteRecordShares({
        workspaceId,
        transactionScope,
        criteria: {
          objectMetadataId: args.objectMetadataId,
          recordIds: [args.recordId],
          rowCause: RecordShareRowCause.OWNER,
        },
      });

      return;
    }

    await this.recordShareRepository.deleteRecordShares({
      workspaceId,
      transactionScope,
      criteria: {
        objectMetadataId: args.objectMetadataId,
        recordIds: [args.recordId],
        principalType: RecordSharePrincipalType.EVERYONE,
        rowCause: RecordShareRowCause.MANUAL,
      },
    });

    if (args.authContext.workspaceMemberId === creatorWorkspaceMemberId) {
      return;
    }

    await this.recordShareRepository.insertRecordShares({
      workspaceId,
      shouldIgnoreConflicts: true,
      transactionScope,
      recordShares: [
        {
          recordId: args.recordId,
          objectMetadataId: args.objectMetadataId,
          principalId: args.authContext.workspaceMemberId,
          principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
          accessLevel: RecordShareAccessLevel.FULL,
          rowCause: RecordShareRowCause.OWNER,
          sourceId: args.recordId,
        },
      ],
    });
  }
}
