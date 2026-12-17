/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { PrivateRecordRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/private-record.repository';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class PrivateRecordSystemWriteService {
  constructor(
    private readonly privateRecordRepository: PrivateRecordRepository,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordAccessGroupWriteService: RecordAccessGroupWriteService,
  ) {}

  async setRecordsPrivacy({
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
}
