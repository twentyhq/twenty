import { Injectable } from '@nestjs/common';

import { INBOX_OBJECT_NAMES_BY_LEGACY_NAME } from 'twenty-shared/ai';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { findAgentChatFlatObjectMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-flat-object-metadata.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { getWorkspaceAgentHistoryTable } from 'src/engine/metadata-modules/ai/ai-history/utils/get-workspace-agent-history-table.util';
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
    transactionScope,
  }: {
    workspaceId: string;
    threadIds: string[];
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

    const uniqueThreadIds = [...new Set(threadIds)];
    const participants = await transactionScope.executeRawQuery(
      `SELECT id FROM ${getWorkspaceAgentHistoryTable(workspaceId)(
        INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentChatThreadParticipant,
      )} WHERE "threadId" = ANY($1::uuid[])`,
      [uniqueThreadIds],
    );

    await this.recordAccessGroupWriteService.recomputeRecords({
      workspaceId,
      objectMetadataId: threadObjectMetadata.id,
      recordIds: uniqueThreadIds,
      transactionScope,
    });
    await this.recordAccessGroupWriteService.recomputeRecords({
      workspaceId,
      objectMetadataId: participantObjectMetadata.id,
      recordIds: participants.map(({ id }) => String(id)),
      transactionScope,
    });
  }
}
