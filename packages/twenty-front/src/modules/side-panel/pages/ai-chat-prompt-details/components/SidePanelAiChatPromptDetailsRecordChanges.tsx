import { styled } from '@linaria/react';
import { type AgentTriggerRecordChange } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { getAgentTriggerRecordLogEvent } from '@/ai-chat/messages/utils/getAgentTriggerRecordLogEvent';
import { LogConsoleRecordChangeFields } from '@/log-console/components/LogConsoleRecordChangeFields';
import { objectMetadataItemsByNameSingularMapSelector } from '@/object-metadata/states/objectMetadataItemsByNameSingularMapSelector';
import { DetailFieldRow } from '@/ui/layout/details/components/DetailFieldRow';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';

const StyledRecordChanges = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

type SidePanelAiChatPromptDetailsRecordChangesProps = {
  eventName: string;
  objectNameSingular: string;
  records: AgentTriggerRecordChange[];
};

export const SidePanelAiChatPromptDetailsRecordChanges = ({
  eventName,
  objectNameSingular,
  records,
}: SidePanelAiChatPromptDetailsRecordChangesProps) => {
  const { getIcon } = useIcons();
  const objectMetadataItemsByNameSingularMap = useAtomStateValue(
    objectMetadataItemsByNameSingularMapSelector,
  );
  const objectMetadataItem =
    objectMetadataItemsByNameSingularMap.get(objectNameSingular);

  if (!isDefined(objectMetadataItem)) {
    return null;
  }

  const { event: eventAction } = splitWorkflowTriggerEventName(eventName);

  const recordChanges = records.flatMap((record) => {
    const logEvent = getAgentTriggerRecordLogEvent({
      eventAction,
      hasDiff: isDefined(record.diff),
    });

    if (!isDefined(logEvent)) {
      return [];
    }

    const { before, after, diff } = record;

    return [
      {
        record,
        entry: { event: logEvent, properties: { before, after, diff } },
      },
    ];
  });

  if (!isNonEmptyArray(recordChanges)) {
    return null;
  }

  return (
    <StyledRecordChanges>
      {recordChanges.map(
        ({ record: { recordId, displayName }, entry }, index) => (
          <LogConsoleRecordChangeFields
            key={recordId}
            entry={entry}
            objectMetadataItem={objectMetadataItem}
            isTitleShown={
              index === 0 ||
              recordChanges[index - 1].entry.event !== entry.event
            }
            leadingRow={
              <DetailFieldRow
                Icon={getIcon(objectMetadataItem.icon)}
                label={objectMetadataItem.labelSingular}
              >
                <ChatReferenceChip
                  reference={{
                    kind: 'record',
                    objectNameSingular: objectMetadataItem.nameSingular,
                    recordId,
                    displayName,
                  }}
                />
              </DetailFieldRow>
            }
            shouldShowPreviousValues
          />
        ),
      )}
    </StyledRecordChanges>
  );
};
