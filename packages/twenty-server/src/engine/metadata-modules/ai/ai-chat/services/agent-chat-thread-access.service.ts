import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';

import { findAgentChatFlatObjectMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-flat-object-metadata.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { isAgentChatRuleAccessEnabled } from 'src/engine/permissions/agent-chat-thread-access/utils/is-agent-chat-rule-access-enabled.util';
import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentChatThreadAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordAccessGroupWriteService: RecordAccessGroupWriteService,
  ) {}

  async isRuleAccessEnabled(workspaceId: string): Promise<boolean> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    return isAgentChatRuleAccessEnabled({ featureFlagsMap });
  }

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
      findAgentChatFlatObjectMetadata(
        flatObjectMetadataMaps,
        'agentChatThread',
      ) ?? throwAgentChatThreadNotFound();
    const participantObjectMetadata =
      findAgentChatFlatObjectMetadata(
        flatObjectMetadataMaps,
        'agentChatThreadParticipant',
      ) ?? throwAgentChatThreadNotFound();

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
