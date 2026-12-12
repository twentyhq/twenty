import { isString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

const findExistingThreadIds = async ({
  workspaceId,
  threadIds,
  threadRepository,
}: {
  workspaceId: string;
  threadIds: string[];
  threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>;
}): Promise<Set<string>> => {
  if (!isNonEmptyArray(threadIds)) {
    return new Set();
  }

  const threads = await threadRepository.find(workspaceId, {
    select: ['id'],
    where: { id: In(threadIds) },
    withDeleted: true,
  });

  return new Set(threads.map(({ id }) => id));
};

export const defaultInboxThreadOwnerToCreator = async ({
  authContext,
  records,
  isUpsert,
  threadRepository,
}: {
  authContext: WorkspaceAuthContext;
  records: RecordInput[];
  isUpsert: boolean;
  threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>;
}): Promise<RecordInput[]> => {
  if (!isUserAuthContext(authContext)) {
    return records;
  }

  const existingThreadIds = isUpsert
    ? await findExistingThreadIds({
        workspaceId: authContext.workspace.id,
        threadIds: records.map(({ id }) => id).filter(isString),
        threadRepository,
      })
    : new Set<string>();

  return records.map((record) =>
    isDefined(record.workspaceMemberId) ||
    (isString(record.id) && existingThreadIds.has(record.id))
      ? record
      : { ...record, workspaceMemberId: authContext.workspaceMemberId },
  );
};
