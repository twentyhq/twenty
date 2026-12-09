import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { In, IsNull, Not } from 'typeorm';

import { hasAgentChatThreadChannelField } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-agent-chat-thread-channel-field.util';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

// Channel chats outlive their owner, so this runs before the owner's chats are deleted
export const detachAgentChatChannelThreadsFromWorkspaceMember = async ({
  workspaceOrmManager,
  flatFieldMetadataMaps,
  workspaceId,
  workspaceMemberId,
}: {
  workspaceOrmManager: Pick<
    WorkspaceOrmManager,
    'executeTransactionInWorkspaceContext'
  >;
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
  workspaceId: string;
  workspaceMemberId: string;
}): Promise<void> => {
  if (!hasAgentChatThreadChannelField({ flatFieldMetadataMaps })) {
    return;
  }

  await workspaceOrmManager.executeTransactionInWorkspaceContext(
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
};
