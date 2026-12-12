import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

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

  const upsertedIds = isUpsert
    ? records.map(({ id }) => id).filter(isString)
    : [];
  const existingThreadIds = new Set(
    upsertedIds.length > 0
      ? (
          await threadRepository.find(authContext.workspace.id, {
            select: ['id'],
            where: { id: In(upsertedIds) },
            withDeleted: true,
          })
        ).map(({ id }) => id)
      : [],
  );

  return records.map((record) =>
    isDefined(record.workspaceMemberId) ||
    (isString(record.id) && existingThreadIds.has(record.id))
      ? record
      : { ...record, workspaceMemberId: authContext.workspaceMemberId },
  );
};
