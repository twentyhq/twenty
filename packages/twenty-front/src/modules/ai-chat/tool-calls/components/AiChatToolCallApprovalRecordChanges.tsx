import { styled } from '@linaria/react';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AiChatToolCallApprovalRecordChangeRow } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChangeRow';
import { useToolCallApprovalFieldDefinitions } from '@/ai-chat/tool-calls/hooks/useToolCallApprovalFieldDefinitions';
import { getProposedRecordFieldValue } from '@/ai-chat/tool-calls/utils/getProposedRecordFieldValue';
import { useGenerateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/hooks/useGenerateDepthRecordGqlFieldsFromObject';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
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

  // relation fields show the related record as their old value, which needs depth 1
  const { recordGqlFields } = useGenerateDepthRecordGqlFieldsFromObject({
    objectNameSingular,
    depth: 1,
  });
  const { record: currentRecord } = useFindOneRecord({
    objectNameSingular,
    objectRecordId: recordId,
    recordGqlFields,
  });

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
          ...(isDefined(currentRecord) ? [currentRecord] : []),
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
