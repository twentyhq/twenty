import { type ObjectRecordUpdateEvent } from 'twenty-shared/database-events';
import { isDefined } from 'twenty-shared/utils';

import { type InboxWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-web-push-event.type';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

const buildMessageEvents = ({
  updatedFields,
  thread,
}: {
  updatedFields: string[];
  thread: Pick<InboxThreadWorkspaceEntity, 'lastActivityAt'>;
}): InboxWebPushEvent[] => {
  if (
    !updatedFields.includes('lastActivityAt') ||
    !isDefined(thread.lastActivityAt)
  ) {
    return [];
  }

  return [
    {
      kind: 'MESSAGE',
      lastActivityAt: new Date(thread.lastActivityAt).toISOString(),
    },
  ];
};

const buildAssignmentEvents = ({
  updatedFields,
  thread,
  actorWorkspaceMemberId,
}: {
  updatedFields: string[];
  thread: Pick<InboxThreadWorkspaceEntity, 'assigneeId' | 'updatedAt'>;
  actorWorkspaceMemberId: string | undefined;
}): InboxWebPushEvent[] => {
  if (
    !updatedFields.includes('assigneeId') ||
    !isDefined(thread.assigneeId) ||
    !isDefined(actorWorkspaceMemberId) ||
    actorWorkspaceMemberId === thread.assigneeId
  ) {
    return [];
  }

  return [
    {
      kind: 'ASSIGNMENT',
      assigneeWorkspaceMemberId: thread.assigneeId,
      assignerWorkspaceMemberId: actorWorkspaceMemberId,
      assignedAt: new Date(thread.updatedAt).toISOString(),
    },
  ];
};

export const buildInboxWebPushEvents = ({
  workspaceMemberId: actorWorkspaceMemberId,
  properties: { updatedFields, after: thread },
}: Pick<
  ObjectRecordUpdateEvent<InboxThreadWorkspaceEntity>,
  'workspaceMemberId'
> & {
  properties: {
    updatedFields: string[];
    after: Pick<
      InboxThreadWorkspaceEntity,
      'lastActivityAt' | 'assigneeId' | 'updatedAt'
    >;
  };
}): InboxWebPushEvent[] => [
  ...buildMessageEvents({ updatedFields, thread }),
  ...buildAssignmentEvents({ updatedFields, thread, actorWorkspaceMemberId }),
];
