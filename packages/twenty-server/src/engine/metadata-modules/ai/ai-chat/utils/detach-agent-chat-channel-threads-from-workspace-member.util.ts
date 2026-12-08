import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { In, IsNull, Not } from 'typeorm';

import { hasAgentChatThreadChannelField } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-agent-chat-thread-channel-field.util';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

// Channel chats outlive their owner, so this runs before the owner's chats are deleted
export const detachAgentChatChannelThreadsFromWorkspaceMember = async ({
  threadRepository,
  flatFieldMetadataMaps,
  workspaceId,
  workspaceMemberId,
}: {
  threadRepository: Pick<
    AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    'find' | 'update'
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

  const channelThreads = await threadRepository.find(workspaceId, {
    select: ['id'],
    where: { workspaceMemberId, channelId: Not(IsNull()) },
  });
  const channelThreadIds = channelThreads.map(({ id }) => id);

  // A repository update can read its rows first, and then refuses more than QUERY_MAX_RECORDS
  for (const channelThreadIdsBatch of chunk(
    channelThreadIds,
    QUERY_MAX_RECORDS,
  )) {
    await threadRepository.update(
      workspaceId,
      { id: In(channelThreadIdsBatch), workspaceMemberId },
      { workspaceMemberId: null },
    );
  }
};
