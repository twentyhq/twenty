import { isNonEmptyString } from '@sniptt/guards';
import { type AgentTriggerPromptDetails } from 'twenty-shared/ai';

import { type RunAgentMessageWithProviderMetadata } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/run-agent-message-with-provider-metadata.type';
import { describeTriggerAppEvent } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/describe-trigger-app-event.util';
import { describeTriggerRecordEvents } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/describe-trigger-record-events.util';
import { type AgentTriggerPayload } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/agent-trigger-payload.type';

const describeTriggerPayload = (payload: AgentTriggerPayload): string => {
  switch (payload.type) {
    case 'CRON':
      return `You were started by your schedule at ${payload.firedAt}.`;
    case 'DATABASE_EVENT':
      return [
        `You were started by the "${payload.eventName}" event on ${payload.events.length} ${payload.objectNameSingular} record(s).`,
        describeTriggerRecordEvents(payload.events),
      ].join('\n');
    case 'APP_EVENT':
      return [
        `You were started by the "${payload.occurrence.type}" event of your application, which occurred at ${payload.occurrence.occurredAt}.`,
        describeTriggerAppEvent(payload.occurrence),
      ].join('\n');
  }
};

export const buildAgentTriggerMessages = ({
  instructions,
  payload,
  promptDetails,
}: {
  instructions: string | null;
  payload: AgentTriggerPayload;
  promptDetails: AgentTriggerPromptDetails;
}): RunAgentMessageWithProviderMetadata[] => [
  {
    role: 'user',
    content: [
      describeTriggerPayload(payload),
      isNonEmptyString(instructions)
        ? instructions
        : 'Act on this according to your system prompt.',
    ].join('\n\n'),
    providerMetadata: { twenty: { agentTrigger: promptDetails } },
  },
];
