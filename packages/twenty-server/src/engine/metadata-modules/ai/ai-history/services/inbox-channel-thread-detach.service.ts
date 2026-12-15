import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { In, IsNull, Not } from 'typeorm';

import { hasAgentChatThreadChannelField } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-agent-chat-thread-channel-field.util';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class InboxChannelThreadDetachService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // Channel chats outlive their owner, so this runs before the owner's chats are deleted
  async detachFromWorkspaceMember({
    workspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<void> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    if (!hasAgentChatThreadChannelField({ flatFieldMetadataMaps })) {
      return;
    }

    await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        const threadRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
            'inboxThread',
            { shouldSkipEventEmission: true },
          );
        const ownedChannelThreadCriteria = {
          workspaceMemberId,
          channelId: Not(IsNull()),
        };

        const channelThreads = await threadRepository.find({
          select: ['id'],
          where: ownedChannelThreadCriteria,
          withDeleted: true,
        });

        for (const channelThreadIdsBatch of chunk(
          channelThreads.map(({ id }) => id),
          QUERY_MAX_RECORDS,
        )) {
          await threadRepository.update(
            { id: In(channelThreadIdsBatch), ...ownedChannelThreadCriteria },
            { workspaceMemberId: null },
          );
        }
      },
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
  }
}
