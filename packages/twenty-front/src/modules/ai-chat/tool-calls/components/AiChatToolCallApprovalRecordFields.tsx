import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AI_CHAT_TOOL_CALL_APPROVAL_CURRENCY_INPUT_SETTINGS } from '@/ai-chat/tool-calls/constants/AiChatToolCallApprovalCurrencyInputSettings';
import { AiChatToolCallApprovalCurrentValue } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCurrentValue';
import { useToolCallApprovalFieldDefinitions } from '@/ai-chat/tool-calls/hooks/useToolCallApprovalFieldDefinitions';
import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';

const StyledField = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
`;

const StyledUnknownField = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  overflow-wrap: anywhere;
`;

type AiChatToolCallApprovalRecordFieldsProps = {
  objectNameSingular: string;
  values: Record<string, unknown>;
  recordId?: string;
  readonly: boolean;
  onChange: (fieldName: string, value: JsonValue) => void;
};

export const AiChatToolCallApprovalRecordFields = ({
  objectNameSingular,
  values,
  recordId,
  readonly,
  onChange,
}: AiChatToolCallApprovalRecordFieldsProps) => {
  const { fieldDefinitionsByArgumentName } =
    useToolCallApprovalFieldDefinitions(objectNameSingular);

  return (
    <>
      {Object.entries(values)
        .filter(([fieldName]) => fieldName !== 'id')
        .map(([fieldName, value]) => {
          const fieldDefinition = fieldDefinitionsByArgumentName.get(fieldName);

          if (!isDefined(fieldDefinition)) {
            return (
              <StyledUnknownField key={fieldName}>
                {`${fieldName}: ${JSON.stringify(value)}`}
              </StyledUnknownField>
            );
          }

          return (
            <StyledField key={fieldName}>
              <FormFieldInput
                field={fieldDefinition}
                settings={AI_CHAT_TOOL_CALL_APPROVAL_CURRENCY_INPUT_SETTINGS}
                defaultValue={value as JsonValue}
                readonly={readonly}
                onChange={(updatedValue) => onChange(fieldName, updatedValue)}
                onClear={() => onChange(fieldName, null)}
              />
              {isDefined(recordId) && (
                <AiChatToolCallApprovalCurrentValue
                  objectNameSingular={objectNameSingular}
                  recordId={recordId}
                  fieldDefinition={fieldDefinition}
                />
              )}
            </StyledField>
          );
        })}
    </>
  );
};
