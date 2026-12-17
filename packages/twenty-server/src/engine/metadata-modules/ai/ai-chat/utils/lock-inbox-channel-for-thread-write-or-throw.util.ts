import { type InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { buildInboxChannelDeletionLockKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-channel-deletion-lock-key.util';
import { throwInboxChannelBusy } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channel-busy.util';
import { throwInboxChannelNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channel-not-found.util';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

export const lockInboxChannelForThreadWriteOrThrow = async ({
  transactionScope,
  channelRepository,
  workspaceId,
  channelId,
}: {
  transactionScope: Pick<WorkspaceTransactionScope, 'executeRawQuery'>;
  channelRepository: Pick<
    WorkspaceScopedRepository<InboxChannelEntity>,
    'existsBy'
  >;
  workspaceId: string;
  channelId: string;
}): Promise<void> => {
  const [{ isLocked }] = await transactionScope.executeRawQuery(
    'SELECT pg_try_advisory_xact_lock_shared(hashtextextended($1, 0)) AS "isLocked"',
    [buildInboxChannelDeletionLockKey({ workspaceId, channelId })],
  );

  const doesChannelExist = await channelRepository.existsBy(workspaceId, {
    id: channelId,
  });

  if (!doesChannelExist) {
    throwInboxChannelNotFound();
  }

  if (!isLocked) {
    throwInboxChannelBusy();
  }
};
