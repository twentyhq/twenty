import {
  type AgentTriggerPromptDetails,
  type ExtendedUIMessagePart,
} from 'twenty-shared/ai';

import { describeTriggerAppEvent } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/describe-trigger-app-event.util';
import { describeTriggerRecordEvents } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/describe-trigger-record-events.util';
import { type ConversationTriggerPayload } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/types/conversation-trigger-payload.type';

const describeCause = (payload: ConversationTriggerPayload): string[] => {
  switch (payload.type) {
    case 'CRON':
      return [];
    case 'DATABASE_EVENT':
      return [
        `It fired on the "${payload.eventName}" event of ${payload.matchedEventCount} ${payload.objectNameSingular} record(s)${payload.matchedEventCount > payload.events.length ? `; only ${payload.events.length} are below` : ''}.`,
        describeTriggerRecordEvents(payload.events),
      ];
    case 'APP_EVENT':
      return [
        `It fired on the "${payload.occurrence.type}" event of an application.`,
        describeTriggerAppEvent(payload.occurrence),
      ];
  }
};

export const buildConversationTriggerMessageParts = ({
  instructions,
  occurredAt,
  payload,
  promptDetails,
}: {
  instructions: string;
  occurredAt: string;
  payload: ConversationTriggerPayload;
  promptDetails: AgentTriggerPromptDetails;
}): ExtendedUIMessagePart[] => [
  {
    type: 'text',
    text: [
      `A subscription of this conversation fired at ${occurredAt}. The member did not just write this: follow the instructions you left for yourself when you subscribed.`,
      ...describeCause(payload),
      instructions,
    ].join('\n\n'),
    providerMetadata: { twenty: { agentTrigger: promptDetails } },
  },
];
