import { plural } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type AgentTriggerRecordChange } from 'twenty-shared/ai';

import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';

type AiChatApplicationPromptRecordSentenceProps = {
  eventName: string;
  records: AgentTriggerRecordChange[];
};

export const AiChatApplicationPromptRecordSentence = ({
  eventName,
  records,
}: AiChatApplicationPromptRecordSentenceProps) => {
  const { event } = splitWorkflowTriggerEventName(eventName);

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
