import { type ObjectRecordUpdateEvent } from 'twenty-shared/database-events';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

const buildMessageEvents = ({
  updatedFields,
  thread,
}: {
  updatedFields: string[];
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    'lastActivityAt' | 'pendingQuestionMessageId'
  >;
}): AgentChatWebPushEvent[] => {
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
      questionMessageId: updatedFields.includes('pendingQuestionMessageId')
        ? thread.pendingQuestionMessageId
        : null,
    },
  ];
};

const buildAssignmentEvents = ({
  updatedFields,
  thread,
  actorWorkspaceMemberId,
}: {
  updatedFields: string[];
  thread: Pick<AgentChatThreadWorkspaceEntity, 'assigneeId' | 'updatedAt'>;
  actorWorkspaceMemberId: string | undefined;
}): AgentChatWebPushEvent[] => {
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

export const buildAgentChatWebPushEvents = ({
  workspaceMemberId: actorWorkspaceMemberId,
  properties: { updatedFields, after: thread },
}: Pick<
  ObjectRecordUpdateEvent<AgentChatThreadWorkspaceEntity>,
  'workspaceMemberId'
> & {
  properties: {
    updatedFields: string[];
    after: Pick<
      AgentChatThreadWorkspaceEntity,
      'lastActivityAt' | 'pendingQuestionMessageId' | 'assigneeId' | 'updatedAt'
    >;
  };
}): AgentChatWebPushEvent[] => [
  ...buildMessageEvents({ updatedFields, thread }),
  ...buildAssignmentEvents({ updatedFields, thread, actorWorkspaceMemberId }),
];
