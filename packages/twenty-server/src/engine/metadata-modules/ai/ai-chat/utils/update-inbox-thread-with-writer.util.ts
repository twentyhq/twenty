import { Equal, IsNull, Or } from 'typeorm';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';

export const updateInboxThreadWithWriter = async ({
  threadRepository,
  threadId,
  values,
  writerWorkspaceMemberId,
}: {
  threadRepository: WorkspaceRepository<AgentChatThreadWorkspaceEntity>;
  threadId: string;
  values: Partial<AgentChatThreadWorkspaceEntity>;
  writerWorkspaceMemberId: string | null;
}): Promise<void> => {
  while (true) {
    const thread =
      (await threadRepository.findOne({
        where: { id: threadId },
        select: ['id', 'writerWorkspaceMemberIds'],
        withDeleted: true,
      })) ?? throwAgentChatThreadNotFound();
    const writerWorkspaceMemberIds = thread.writerWorkspaceMemberIds ?? [];

    if (
      !isDefined(writerWorkspaceMemberId) ||
      writerWorkspaceMemberIds.includes(writerWorkspaceMemberId)
    ) {
      await threadRepository.update({ id: threadId }, values);

      return;
    }

    const { generatedMaps: updatedThreads } = await threadRepository.update(
      {
        id: threadId,
        writerWorkspaceMemberIds: isNonEmptyArray(writerWorkspaceMemberIds)
          ? Equal(writerWorkspaceMemberIds)
          : Or(IsNull(), Equal([])),
      },
      {
        ...values,
        writerWorkspaceMemberIds: [
          ...writerWorkspaceMemberIds,
          writerWorkspaceMemberId,
        ],
      },
    );

    if (isNonEmptyArray(updatedThreads)) {
      return;
    }
  }
};
