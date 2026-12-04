import { Trans } from '@lingui/react/macro';
import { type AgentTriggerPromptDetails } from 'twenty-shared/ai';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { ChatApplicationPromptRecordSentence } from '@/ai-chat/messages/components/ChatApplicationPromptRecordSentence';

type AiChatApplicationPromptSentenceProps = {
  triggerDetails: AgentTriggerPromptDetails | undefined;
};

export const ChatApplicationPromptSentence = ({
  triggerDetails,
}: AiChatApplicationPromptSentenceProps) => {
  if (!isDefined(triggerDetails)) {
    return <Trans>Started automatically</Trans>;
  }

  switch (triggerDetails.type) {
    case 'CRON':
      return <Trans>Started on schedule</Trans>;
    case 'APP_EVENT': {
      const { eventName } = triggerDetails;

      return <Trans>Started by the {eventName} app event</Trans>;
    }
    case 'DATABASE_EVENT':
      return (
        <ChatApplicationPromptRecordSentence
          eventName={triggerDetails.eventName}
          records={triggerDetails.records}
        />
      );
    default:
      return assertUnreachable(triggerDetails);
  }
};
