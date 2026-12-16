import { isDefined } from 'twenty-shared/utils';

import { type InboxWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-web-push-event.type';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export const isInboxWebPushEventOutdated = ({
  event,
  thread,
}: {
  event: InboxWebPushEvent;
  thread: Pick<InboxThreadWorkspaceEntity, 'lastActivityAt' | 'assigneeId'>;
}): boolean => {
  if (event.kind === 'ASSIGNMENT') {
    return thread.assigneeId !== event.assigneeWorkspaceMemberId;
  }

  return (
    !isDefined(thread.lastActivityAt) ||
    new Date(thread.lastActivityAt).getTime() >
      new Date(event.lastActivityAt).getTime()
  );
};
