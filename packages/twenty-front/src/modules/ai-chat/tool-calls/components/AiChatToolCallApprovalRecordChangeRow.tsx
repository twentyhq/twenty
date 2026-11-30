import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isString } from '@sniptt/guards';
import { useId, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconPencil } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Field } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AiChatApprovalChangedValue } from '@/ai-chat/tool-calls/components/AiChatApprovalChangedValue';
import { AiChatToolCallApprovalFieldDisplay } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFieldDisplay';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { RecordFormFieldInput } from '@/object-record/record-form/components/RecordFormFieldInput';
import { getRecordFormFieldInputInstanceId } from '@/object-record/record-form/utils/getRecordFormFieldInputInstanceId';

const FIELD_LABEL_WIDTH = '90px';

const StyledRow = styled.div<{ isEditable: boolean }>`
  align-items: center;
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  cursor: ${({ isEditable }) => (isEditable ? 'pointer' : 'default')};
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: ${FIELD_LABEL_WIDTH} minmax(0, 1fr) auto;
  min-height: 32px;
  padding: 0 ${themeCssVariables.spacing[1]};

  &:hover {
    background: ${({ isEditable }) =>
      isEditable ? themeCssVariables.background.transparent.light : 'none'};
  }

  &:focus-visible {
    outline: 1px solid ${themeCssVariables.color.blue};
    outline-offset: -1px;
  }
`;

const StyledLabel = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
`;

const StyledLabelText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
`;

const StyledValue = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  pointer-events: none;
`;

const StyledEditIcon = styled.span`
  color: ${themeCssVariables.font.color.light};
  display: inline-flex;
`;

const StyledEditor = styled.div`
  grid-column: 2 / -1;
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const StyledPlaceholder = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

const focusFirstInput = (editor: HTMLDivElement | null) =>
  editor
    ?.querySelector<HTMLElement>(
      'input, textarea, [contenteditable], button, [tabindex="0"]',
    )
    ?.focus();

type AiChatToolCallApprovalRecordChangeRowProps = {
  toolCallId: string;
  objectNameSingular: string;
  previousRecordId?: string;
  fieldName: string;
  fieldDefinition?: FieldDefinition<FieldMetadata>;
  value: unknown;
  readonly: boolean;
  onChange?: (fieldName: string, value: JsonValue) => void;
};

export const AiChatToolCallApprovalRecordChangeRow = ({
  toolCallId,
  objectNameSingular,
  previousRecordId,
  fieldName,
  fieldDefinition,
  value,
  readonly,
  onChange,
}: AiChatToolCallApprovalRecordChangeRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const [isEditing, setIsEditing] = useState(false);
  const labelId = useId();

  if (!isDefined(fieldDefinition)) {
    return (
      <StyledRow isEditable={false}>
        <StyledLabel>
          <StyledLabelText>{fieldName}</StyledLabelText>
        </StyledLabel>
        <span>{isString(value) ? value : JSON.stringify(value)}</span>
      </StyledRow>
    );
  }

  const FieldIcon = getIcon(fieldDefinition.iconName);
  const isEditable = !readonly && isDefined(onChange);

  const startEditing = () => {
    if (isEditable) {
      setIsEditing(true);
    }
  };

  const renderValue = () => {
    if (!isDefined(value)) {
      return <StyledPlaceholder>{t`Empty`}</StyledPlaceholder>;
    }

    if (isFieldRelationManyToOne(fieldDefinition) && isString(value)) {
      return (
        <AiChatToolCallApprovalRecord
          objectNameSingular={
            fieldDefinition.metadata.relationObjectMetadataNameSingular
          }
          recordId={value}
        />
      );
    }

    return (
      <AiChatToolCallApprovalFieldDisplay
        objectNameSingular={objectNameSingular}
        recordId={toolCallId}
        fieldDefinition={fieldDefinition}
      />
    );
  };

  const label = (
    <StyledLabel>
      <FieldIcon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />
      <StyledLabelText id={labelId}>{fieldDefinition.label}</StyledLabelText>
    </StyledLabel>
  );

  if (isEditing && isDefined(onChange)) {
    return (
      <StyledRow isEditable={false}>
        {label}
        <StyledEditor
          role="group"
          aria-labelledby={labelId}
          ref={focusFirstInput}
        >
          <RecordFieldComponentInstanceContext.Provider
            value={{
              instanceId: getRecordFormFieldInputInstanceId({
                formInstanceId: toolCallId,
                fieldMetadataId: fieldDefinition.fieldMetadataId,
              }),
            }}
          >
            <Field.Root>
              <RecordFormFieldInput
                field={{ ...fieldDefinition, label: '' }}
                defaultValue={value as JsonValue}
                readonly={readonly}
                onChange={(updatedValue) => onChange(fieldName, updatedValue)}
                onClear={() => onChange(fieldName, null)}
              />
            </Field.Root>
          </RecordFieldComponentInstanceContext.Provider>
        </StyledEditor>
      </StyledRow>
    );
  }

  return (
    <StyledRow
      isEditable={isEditable}
      role={isEditable ? 'button' : undefined}
      tabIndex={isEditable ? 0 : undefined}
      aria-label={isEditable ? t`Edit ${fieldDefinition.label}` : undefined}
      onClick={startEditing}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          startEditing();
        }
      }}
    >
      {label}
      <StyledValue>
        <AiChatApprovalChangedValue
          previousValue={
            isDefined(previousRecordId) ? (
              <AiChatToolCallApprovalFieldDisplay
                objectNameSingular={objectNameSingular}
                recordId={previousRecordId}
                fieldDefinition={fieldDefinition}
              />
            ) : undefined
          }
          value={renderValue()}
        />
      </StyledValue>
      {isEditable && (
        <StyledEditIcon aria-hidden="true">
          <IconPencil size={theme.icon.size.sm} />
        </StyledEditIcon>
      )}
    </StyledRow>
  );
};
