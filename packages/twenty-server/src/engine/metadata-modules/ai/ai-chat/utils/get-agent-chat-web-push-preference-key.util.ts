import {
  type AgentChatInboxState,
  computeInboxThreadAttention,
  getEffectiveInboxPreferences,
  getInboxPushPreferenceKey,
  type InboxAttentionPreferences,
  type InboxPreferenceKey,
  type InboxPushEvent,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';
import { buildInboxThreadFacts } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-facts.util';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

export const getAgentChatWebPushPreferenceKey = ({
  event,
  thread,
  workspaceMemberId,
  participant,
  preferences,
  hasUnalertedMention,
}: {
  event: AgentChatWebPushEvent;
  thread: Parameters<typeof buildInboxThreadFacts>[0]['thread'] &
    Pick<AgentChatThreadWorkspaceEntity, 'lastMessageSenderWorkspaceMemberId'>;
  workspaceMemberId: string;
  participant: AgentChatInboxState;
  preferences: InboxAttentionPreferences;
  hasUnalertedMention: boolean;
}): InboxPreferenceKey | null => {
  const memberEventChecks: [InboxPushEvent, boolean][] = [
    [
      'MESSAGE',
      event.kind === 'MESSAGE' &&
        thread.lastMessageSenderWorkspaceMemberId !== workspaceMemberId,
    ],
    ['MENTION', hasUnalertedMention],
    [
      'QUESTION',
      event.kind === 'MESSAGE' &&
        isDefined(event.questionMessageId) &&
        event.questionMessageId === thread.pendingQuestionMessageId,
    ],
    [
      'ASSIGNMENT',
      event.kind === 'ASSIGNMENT' &&
        event.assigneeWorkspaceMemberId === workspaceMemberId,
    ],
  ];
  const facts = buildInboxThreadFacts({
    workspaceMemberId,
    thread,
    participant,
  });

  return getInboxPushPreferenceKey({
    attention: computeInboxThreadAttention({ facts, preferences }),
    events: memberEventChecks.flatMap(([memberEvent, hasHappened]) =>
      hasHappened ? [memberEvent] : [],
    ),
    effectivePreferences: getEffectiveInboxPreferences({
      preferences,
      channelId: facts.channelId,
    }),
  });
};
