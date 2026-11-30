import { plural } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type AgentTriggerPromptDetails } from 'twenty-shared/ai';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';

type AiChatApplicationPromptSentenceProps = {
  triggerDetails: AgentTriggerPromptDetails | undefined;
};

export const AiChatApplicationPromptSentence = ({
  triggerDetails,
}: AiChatApplicationPromptSentenceProps) => {
  if (!isDefined(triggerDetails)) {
    return <Trans>Started automatically</Trans>;
  }

  if (triggerDetails.type === 'CRON') {
    return <Trans>Started on schedule</Trans>;
  }

  if (triggerDetails.type !== 'DATABASE_EVENT') {
    return assertUnreachable(triggerDetails);
  }

  const { event } = splitWorkflowTriggerEventName(triggerDetails.eventName);
  const { records } = triggerDetails;

  if (records.length === 1) {
    const [{ objectNameSingular, recordId, displayName }] = records;
    const recordChip = (
      <ChatReferenceChip
        reference={{
          kind: 'record',
          objectNameSingular,
          recordId,
          displayName,
        }}
      />
    );

    switch (event) {
      case 'created':
        return <Trans>Started when {recordChip} was created</Trans>;
      case 'updated':
        return <Trans>Started when {recordChip} was updated</Trans>;
      case 'deleted':
        return <Trans>Started when {recordChip} was deleted</Trans>;
      case 'destroyed':
        return <Trans>Started when {recordChip} was permanently deleted</Trans>;
      case 'restored':
        return <Trans>Started when {recordChip} was restored</Trans>;
      case 'upserted':
        return <Trans>Started when {recordChip} was created or updated</Trans>;
      default:
        return <Trans>Started when {recordChip} changed</Trans>;
    }
  }

  return plural(records.length, {
    one: 'Started when # record changed',
    other: 'Started when # records changed',
  });
};
