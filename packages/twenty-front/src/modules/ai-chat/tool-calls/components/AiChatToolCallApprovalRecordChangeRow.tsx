import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isString } from '@sniptt/guards';
import { useId, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconCheck, IconPencil } from 'twenty-ui/icon';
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
  min-height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[1]};

  &:hover {
    background: ${({ isEditable }) =>
      isEditable ? themeCssVariables.background.transparent.light : 'none'};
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

const StyledEditAction = styled.span`
  display: inline-flex;
`;

const StyledEditor = styled.div`
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const StyledPlaceholder = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

const FOCUSABLE_ELEMENT_SELECTOR = doNotTranslate(
  'input, textarea, [contenteditable], button, [tabindex="0"]',
);

const focusFirstFocusableElement = (container: HTMLElement | null) =>
  container?.querySelector<HTMLElement>(FOCUSABLE_ELEMENT_SELECTOR)?.focus();

type AiChatToolCallApprovalRecordChangeRowProps = {
  toolCallId: string;
  objectNameSingular: string;
  fieldName: string;
  fieldDefinition?: FieldDefinition<FieldMetadata>;
  value: unknown;
  previousRecordId?: string;
  previousValue?: unknown;
  readonly: boolean;
  onChange?: (fieldName: string, value: JsonValue) => void;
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
  const { getIcon } = useIcons();
  const [editingState, setEditingState] = useState<
    'idle' | 'editing' | 'edited'
  >('idle');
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
  const fieldLabel = fieldDefinition.label;
  const isEditable = !readonly && isDefined(onChange);

  const startEditing = () => {
    if (isEditable) {
      setEditingState('editing');
    }
  };

  const stopEditing = () => setEditingState('edited');

  const renderFieldValue = ({
    fieldValue,
    valueRecordId,
  }: {
    fieldValue: unknown;
    valueRecordId: string;
  }) => {
    if (!isDefined(fieldValue)) {
      return <StyledPlaceholder>{t`Empty`}</StyledPlaceholder>;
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
      <StyledLabelText id={labelId}>{fieldLabel}</StyledLabelText>
    </StyledLabel>
  );

  if (editingState === 'editing' && isDefined(onChange)) {
    return (
      <StyledRow isEditable={false}>
        {label}
        <StyledEditor
          role="group"
          aria-labelledby={labelId}
          ref={focusFirstFocusableElement}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              stopEditing();
            }
          }}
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
        <LightIconButton
          size="sm"
          emphasis="subtle"
          aria-label={t`Done editing ${fieldLabel}`}
          tooltip={t`Done`}
          onClick={stopEditing}
        >
          <IconCheck />
        </LightIconButton>
      </StyledRow>
    );
  }

  return (
    <StyledRow isEditable={isEditable} onClick={startEditing}>
      {label}
      <StyledValue>
        <AiChatApprovalChangedValue
          previousValue={
            isDefined(previousRecordId)
              ? renderFieldValue({
                  fieldValue: previousValue,
                  valueRecordId: previousRecordId,
                })
              : undefined
          }
          value={renderFieldValue({
            fieldValue: value,
            valueRecordId: toolCallId,
          })}
        />
      </StyledValue>
      {isEditable && (
        <StyledEditAction
          ref={
            editingState === 'edited' ? focusFirstFocusableElement : undefined
          }
        >
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={t`Edit ${fieldLabel}`}
            tooltip={t`Edit`}
            onClick={startEditing}
          >
            <IconPencil />
          </LightIconButton>
        </StyledEditAction>
      )}
    </StyledRow>
  );
};
