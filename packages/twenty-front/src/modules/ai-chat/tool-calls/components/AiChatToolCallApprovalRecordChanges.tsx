import { styled } from '@linaria/react';
import { capitalize } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AiChatToolCallApprovalRecordChangeRow } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChangeRow';
import { useToolCallApprovalFieldDefinitions } from '@/ai-chat/tool-calls/hooks/useToolCallApprovalFieldDefinitions';
import { getProposedRecordFieldValue } from '@/ai-chat/tool-calls/utils/getProposedRecordFieldValue';
import { UpsertRecordsInStoreEffect } from '@/object-record/record-store/components/UpsertRecordsInStoreEffect';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const StyledRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
`;

type AiChatToolCallApprovalRecordChangesProps = {
  toolCallId: string;
  objectNameSingular: string;
  recordId: string;
  values: Record<string, unknown>;
  readonly: boolean;
  onChange?: (fieldName: string, value: JsonValue) => void;
};

export const AiChatToolCallApprovalRecordChanges = ({
  toolCallId,
  objectNameSingular,
  recordId,
  values,
  readonly,
  onChange,
}: AiChatToolCallApprovalRecordChangesProps) => {
  const { fieldDefinitionsByArgumentName } =
    useToolCallApprovalFieldDefinitions(objectNameSingular);

  const recordStore = useAtomFamilyStateValue(recordStoreFamilyState, recordId);

  const changedFieldNames = Object.keys(values).filter(
    (fieldName) => fieldName !== 'id',
  );

  const proposedValues = Object.fromEntries(
    changedFieldNames.map((fieldName) => [
      fieldName,
      getProposedRecordFieldValue({
        fieldDefinition: fieldDefinitionsByArgumentName.get(fieldName),
        proposedValue: values[fieldName],
        currentValue: recordStore?.[fieldName],
      }),
    ]),
  );

  return (
    <StyledRows>
      <UpsertRecordsInStoreEffect
        records={[
          {
            ...proposedValues,
            id: toolCallId,
            __typename: capitalize(objectNameSingular),
          },
        ]}
      />
      {changedFieldNames.map((fieldName) => (
        <AiChatToolCallApprovalRecordChangeRow
          key={fieldName}
          toolCallId={toolCallId}
          objectNameSingular={objectNameSingular}
          previousRecordId={recordId}
          fieldName={fieldName}
          fieldDefinition={fieldDefinitionsByArgumentName.get(fieldName)}
          value={proposedValues[fieldName]}
          readonly={readonly}
          onChange={onChange}
        />
      ))}
    </StyledRows>
  );
};
