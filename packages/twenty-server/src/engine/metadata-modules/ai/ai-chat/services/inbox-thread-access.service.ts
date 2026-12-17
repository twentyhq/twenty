import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';

import { findInboxFlatObjectMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-inbox-flat-object-metadata.util';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class InboxThreadAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordAccessGroupWriteService: RecordAccessGroupWriteService,
  ) {}

  async recomputeThreadsAccess({
    workspaceId,
    threadIds,
    participantIds,
    transactionScope,
  }: {
    workspaceId: string;
    threadIds: string[];
    participantIds: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    if (!isNonEmptyArray(threadIds)) {
      return;
    }

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const threadObjectMetadata =
      findInboxFlatObjectMetadata(flatObjectMetadataMaps, 'inboxThread') ??
      throwInboxThreadNotFound();
    const participantObjectMetadata =
      findInboxFlatObjectMetadata(
        flatObjectMetadataMaps,
        'inboxThreadParticipant',
      ) ?? throwInboxThreadNotFound();

    await this.recordAccessGroupWriteService.recomputeRecords({
      workspaceId,
      objectMetadataId: threadObjectMetadata.id,
      recordIds: [...new Set(threadIds)],
      transactionScope,
    });
    await this.recordAccessGroupWriteService.recomputeRecords({
      workspaceId,
      objectMetadataId: participantObjectMetadata.id,
      recordIds: participantIds,
      transactionScope,
    });
  }
}
