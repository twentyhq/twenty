import {
  type InboxState,
  computeInboxThreadAttention,
  getEffectiveInboxPreferences,
  getInboxPushPreferenceKey,
  type InboxAttentionPreferences,
  type InboxPreferenceKey,
  type InboxPushEvent,
} from 'twenty-shared/ai';

import { type InboxWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-web-push-event.type';
import { buildInboxThreadFacts } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-facts.util';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export const getInboxWebPushPreferenceKey = ({
  event,
  thread,
  workspaceMemberId,
  participant,
  preferences,
  hasUnalertedMention,
  hasUnalertedQuestion,
}: {
  event: InboxWebPushEvent;
  thread: Parameters<typeof buildInboxThreadFacts>[0]['thread'] &
    Pick<InboxThreadWorkspaceEntity, 'lastMessageSenderWorkspaceMemberId'>;
  workspaceMemberId: string;
  participant: InboxState;
  preferences: InboxAttentionPreferences;
  hasUnalertedMention: boolean;
  hasUnalertedQuestion: boolean;
}): InboxPreferenceKey | null => {
  const memberEventChecks: [InboxPushEvent, boolean][] = [
    [
      'MESSAGE',
      event.kind === 'MESSAGE' &&
        thread.lastMessageSenderWorkspaceMemberId !== workspaceMemberId,
    ],
    ['MENTION', hasUnalertedMention],
    ['QUESTION', hasUnalertedQuestion],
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
