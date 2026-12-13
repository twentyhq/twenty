import { styled } from '@linaria/react';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AiChatToolCallApprovalRecordChangeRow } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChangeRow';
import { useToolCallApprovalFieldDefinitions } from '@/ai-chat/tool-calls/hooks/useToolCallApprovalFieldDefinitions';
import { getProposedRecordFieldValue } from '@/ai-chat/tool-calls/utils/getProposedRecordFieldValue';
import { UpsertRecordsInStoreEffect } from '@/object-record/record-store/components/UpsertRecordsInStoreEffect';

const StyledRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
  margin: calc(-1 * ${themeCssVariables.spacing[1]});
`;

type AiChatToolCallApprovalRecordChangesProps = {
  toolCallId: string;
  objectNameSingular: string;
  values: Record<string, unknown>;
  currentValues?: Record<string, unknown>;
  readonly: boolean;
  onChange?: (fieldName: string, value: JsonValue) => void;
};

export const AiChatToolCallApprovalRecordChanges = ({
  toolCallId,
  objectNameSingular,
  values,
  currentValues,
  readonly,
  onChange,
}: AiChatToolCallApprovalRecordChangesProps) => {
  const { fieldDefinitionsByArgumentName } =
    useToolCallApprovalFieldDefinitions(objectNameSingular);

  const recordTypename = capitalize(objectNameSingular);
  // kept apart from the live record, which this proposal-time snapshot must not overwrite
  const currentValuesRecordId = `${toolCallId}-current`;

  const changedFieldNames = Object.keys(values).filter(
    (fieldName) => fieldName !== 'id',
  );

  const proposedValues = Object.fromEntries(
    changedFieldNames.map((fieldName) => [
      fieldName,
      getProposedRecordFieldValue({
        fieldDefinition: fieldDefinitionsByArgumentName.get(fieldName),
        proposedValue: values[fieldName],
        currentValue: currentValues?.[fieldName],
      }),
    ]),
  );

  return (
    <StyledRows>
      <UpsertRecordsInStoreEffect
        records={[
          { ...proposedValues, id: toolCallId, __typename: recordTypename },
          ...(isDefined(currentValues)
            ? [
                {
                  ...currentValues,
                  id: currentValuesRecordId,
                  __typename: recordTypename,
                },
              ]
            : []),
        ]}
      />
      {changedFieldNames.map((fieldName) => (
        <AiChatToolCallApprovalRecordChangeRow
          key={fieldName}
          toolCallId={toolCallId}
          objectNameSingular={objectNameSingular}
          fieldName={fieldName}
          fieldDefinition={fieldDefinitionsByArgumentName.get(fieldName)}
          value={proposedValues[fieldName]}
          previousRecordId={
            isDefined(currentValues) && fieldName in currentValues
              ? currentValuesRecordId
              : undefined
          }
          previousValue={currentValues?.[fieldName]}
          readonly={readonly}
          onChange={onChange}
        />
      ))}
    </StyledRows>
  );
};
