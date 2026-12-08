import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AiChatApprovalEditableValueButton } from '@/ai-chat/tool-calls/components/AiChatApprovalEditableValueButton';
import { AiChatApprovalEmptyValue } from '@/ai-chat/tool-calls/components/AiChatApprovalEmptyValue';
import { AiChatApprovalInlinePreviousValue } from '@/ai-chat/tool-calls/components/AiChatApprovalInlinePreviousValue';
import { AiChatApprovalPreviousValuePopover } from '@/ai-chat/tool-calls/components/AiChatApprovalPreviousValuePopover';
import { AiChatApprovalRecordChangeFormEditor } from '@/ai-chat/tool-calls/components/AiChatApprovalRecordChangeFormEditor';
import { AiChatApprovalRecordChangeInlineValue } from '@/ai-chat/tool-calls/components/AiChatApprovalRecordChangeInlineValue';
import { AiChatToolCallApprovalFieldDisplay } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFieldDisplay';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { isAiChatApprovalInlineEditableField } from '@/ai-chat/tool-calls/utils/isAiChatApprovalInlineEditableField';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { getFieldButtonIcon } from '@/object-record/record-field/ui/utils/getFieldButtonIcon';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';

const FIELD_LABEL_WIDTH = '90px';

const StyledRow = styled.div`
  align-items: center;
  box-sizing: border-box;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: ${FIELD_LABEL_WIDTH} minmax(0, 1fr) auto;
  min-height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[1]};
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
`;

const StyledStaticValue = styled.span`
  display: inline-flex;
  min-width: 0;
  pointer-events: none;
`;

type AiChatToolCallApprovalRecordChangeRowProps = {
  toolCallId: string;
  objectNameSingular: string;
  fieldName: string;
  fieldDefinition?: FieldDefinition<FieldMetadata>;
  value: unknown;
  previousRecordId?: string;
  previousValue?: unknown;
  readonly: boolean;
  onChange?: (fieldName: string, value: unknown) => void;
};

export const AiChatToolCallApprovalRecordChangeRow = ({
  toolCallId,
  objectNameSingular,
  fieldName,
  fieldDefinition,
  value,
  previousRecordId,
  previousValue,
  readonly,
  onChange,
}: AiChatToolCallApprovalRecordChangeRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [isFormEditing, setIsFormEditing] = useState(false);
  const { getIcon } = useIcons();

  if (!isDefined(fieldDefinition)) {
    return (
      <StyledRow>
        <StyledLabel>
          <StyledLabelText>{fieldName}</StyledLabelText>
        </StyledLabel>
        <span>{isString(value) ? value : JSON.stringify(value)}</span>
      </StyledRow>
    );
  }

  const FieldIcon = getIcon(fieldDefinition.iconName);
  const fieldLabel = fieldDefinition.label;
  const isEditable = !readonly && isDefined(onChange);

  const renderFieldValue = ({
    fieldValue,
    valueRecordId,
    isStoredValue = false,
  }: {
    fieldValue: unknown;
    valueRecordId: string;
    isStoredValue?: boolean;
  }) => {
    if (
      !isDefined(fieldValue) ||
      (isStoredValue && isFieldValueEmpty({ fieldDefinition, fieldValue }))
    ) {
      return <AiChatApprovalEmptyValue />;
    }

    if (isFieldRelationManyToOne(fieldDefinition) && isString(fieldValue)) {
      return (
        <AiChatToolCallApprovalRecord
          objectNameSingular={
            fieldDefinition.metadata.relationObjectMetadataNameSingular
          }
          recordId={fieldValue}
        />
      );
    }

    return (
      <AiChatToolCallApprovalFieldDisplay
        objectNameSingular={objectNameSingular}
        recordId={valueRecordId}
        fieldDefinition={fieldDefinition}
      />
    );
  };

  const label = (
    <StyledLabel>
      <FieldIcon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />
      <StyledLabelText>{fieldLabel}</StyledLabelText>
    </StyledLabel>
  );

  const proposedValue = renderFieldValue({
    fieldValue: value,
    valueRecordId: toolCallId,
  });

  const editLabel = t`Edit ${fieldLabel}`;
  const EditIcon = getFieldButtonIcon(fieldDefinition);

  if (isFormEditing && isEditable) {
    return (
      <StyledRow>
        {label}
        <AiChatApprovalRecordChangeFormEditor
          formInstanceId={toolCallId}
          fieldDefinition={fieldDefinition}
          defaultValue={value as JsonValue}
          onChange={(newValue) => onChange(fieldName, newValue)}
          onDone={() => setIsFormEditing(false)}
        />
      </StyledRow>
    );
  }

  const renderEditableValue = () => {
    if (!isEditable) {
      return <StyledStaticValue>{proposedValue}</StyledStaticValue>;
    }

    if (!isAiChatApprovalInlineEditableField(fieldDefinition)) {
      return (
        <AiChatApprovalEditableValueButton
          ariaLabel={editLabel}
          EditIcon={EditIcon}
          onClick={() => setIsFormEditing(true)}
        >
          {proposedValue}
        </AiChatApprovalEditableValueButton>
      );
    }

    return (
      <AiChatApprovalRecordChangeInlineValue
        recordId={toolCallId}
        fieldDefinition={fieldDefinition}
        ariaLabel={editLabel}
        EditIcon={EditIcon}
        onChange={(newValue) => onChange(fieldName, newValue)}
        onEditingChange={setIsEditing}
      >
        {proposedValue}
      </AiChatApprovalRecordChangeInlineValue>
    );
  };

  const editableValue = renderEditableValue();

  if (!isDefined(previousRecordId)) {
    return (
      <StyledRow>
        {label}
        <StyledValue>{editableValue}</StyledValue>
      </StyledRow>
    );
  }

  const isPreviousValueEmpty =
    !isDefined(previousValue) ||
    isFieldValueEmpty({ fieldDefinition, fieldValue: previousValue });
  const previousValueDisplay = renderFieldValue({
    fieldValue: previousValue,
    valueRecordId: previousRecordId,
    isStoredValue: true,
  });

  return (
    <StyledRow>
      {label}
      <StyledValue>
        <AiChatApprovalPreviousValuePopover
          previousValue={previousValueDisplay}
          isPreviousValueEmpty={isPreviousValueEmpty}
          isSuppressed={isEditing}
        >
          {!isPreviousValueEmpty && (
            <AiChatApprovalInlinePreviousValue>
              {previousValueDisplay}
            </AiChatApprovalInlinePreviousValue>
          )}
          {editableValue}
        </AiChatApprovalPreviousValuePopover>
      </StyledValue>
    </StyledRow>
  );
};
