import { UPDATE_INBOX_THREAD_STATE_MUTATION } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { type InboxThreadAction } from '../../types/InboxThreadAction';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const updateInboxThreadState = async ({
  threadId,
  action,
  snoozedUntil,
}: {
  threadId: string;
  action: InboxThreadAction;
  snoozedUntil?: Date;
}): Promise<void> => {
  await requestGraphql({
    session: await requireFreshSession(),
    endpoint: 'metadata',
    query: UPDATE_INBOX_THREAD_STATE_MUTATION,
    variables: {
      threadIds: [threadId],
      action,
      snoozedUntil: snoozedUntil?.toISOString(),
    },
  });
};
