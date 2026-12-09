import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';
import { type IconComponent } from 'twenty-ui/icon';

import { AiChatApprovalEditableValueButton } from '@/ai-chat/tool-calls/components/AiChatApprovalEditableValueButton';
import { FieldInput } from '@/object-record/record-field/ui/components/FieldInput';
import {
  FieldContext,
  type RecordUpdateHook,
} from '@/object-record/record-field/ui/contexts/FieldContext';
import {
  FieldInputEventContext,
  type FieldInputEvent,
  type FieldInputEventArgs,
} from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { useInitDraftValue } from '@/object-record/record-field/ui/hooks/useInitDraftValue';
import { useOpenFieldInputEditMode } from '@/object-record/record-field/ui/hooks/useOpenFieldInputEditMode';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RecordInlineCellContext } from '@/object-record/record-inline-cell/components/RecordInlineCellContext';
import { RecordInlineCellEditMode } from '@/object-record/record-inline-cell/components/RecordInlineCellEditMode';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';

const AI_CHAT_APPROVAL_FIELD_INPUT_PREFIX = 'ai-chat-approval';

const StyledAnchor = styled.span`
  display: flex;
  min-width: 0;
  position: relative;
  width: 100%;
`;

type AiChatApprovalRecordChangeInlineValueProps = {
  recordId: string;
  fieldDefinition: FieldDefinition<FieldMetadata>;
  ariaLabel: string;
  EditIcon?: IconComponent;
  onChange: (value: unknown) => void;
  onEditingChange?: (isEditing: boolean) => void;
  children: ReactNode;
};

export const AiChatApprovalRecordChangeInlineValue = ({
  recordId,
  fieldDefinition,
  ariaLabel,
  EditIcon,
  onChange,
  onEditingChange,
  children,
}: AiChatApprovalRecordChangeInlineValueProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const { openFieldInput, closeFieldInput } = useOpenFieldInputEditMode();
  const initFieldInputDraftValue = useInitDraftValue();

  const instanceId = getRecordFieldInputInstanceId({
    recordId,
    fieldName: fieldDefinition.metadata.fieldName,
    prefix: AI_CHAT_APPROVAL_FIELD_INPUT_PREFIX,
  });

  const openEditMode = () => {
    initFieldInputDraftValue({
      recordId,
      fieldDefinition,
      fieldComponentInstanceId: instanceId,
    });
    openFieldInput({
      fieldDefinition,
      recordId,
      prefix: AI_CHAT_APPROVAL_FIELD_INPUT_PREFIX,
    });
    setIsEditing(true);
    onEditingChange?.(true);
  };

  const closeEditMode = () => {
    closeFieldInput({
      fieldDefinition,
      recordId,
      prefix: AI_CHAT_APPROVAL_FIELD_INPUT_PREFIX,
    });
    setIsEditing(false);
    onEditingChange?.(false);
  };

  const persist = ({ newValue, skipPersist = false }: FieldInputEventArgs) => {
    if (!skipPersist) {
      onChange(newValue ?? null);
    }
  };

  const applyAndClose: FieldInputEvent = (fieldInputEventArgs) => {
    persist(fieldInputEventArgs);
    closeEditMode();
  };

  const handleSubmit: FieldInputEvent = ({
    skipClose = false,
    ...persistArgs
  }) => {
    persist(persistArgs);

    if (!skipClose) {
      closeEditMode();
    }
  };

  // clearing a select reports through this hook, not through the input events
  const useUpdateProposedValue: RecordUpdateHook = () => [
    ({ variables }) =>
      onChange(
        variables.updateOneRecordInput[fieldDefinition.metadata.fieldName] ??
          null,
      ),
    {},
  ];

  return (
    <RecordFieldComponentInstanceContext.Provider value={{ instanceId }}>
      <FieldContext.Provider
        value={{
          recordId,
          fieldDefinition,
          isLabelIdentifier: false,
          isRecordFieldReadOnly: false,
          isDisplayModeFixHeight: true,
          maxWidth: 200,
          onCloseEditMode: closeEditMode,
          useUpdateRecord: useUpdateProposedValue,
        }}
      >
        <RecordInlineCellContext.Provider
          value={{
            readonly: false,
            onOpenEditMode: openEditMode,
            onCloseEditMode: closeEditMode,
          }}
        >
          <StyledAnchor
            id={instanceId}
            onFocus={(event) => event.stopPropagation()}
            onBlur={(event) => event.stopPropagation()}
          >
            <AiChatApprovalEditableValueButton
              ariaLabel={ariaLabel}
              EditIcon={EditIcon}
              onClick={openEditMode}
            >
              {children}
            </AiChatApprovalEditableValueButton>
            {isEditing && (
              <FieldInputEventContext.Provider
                value={{
                  onCancel: closeEditMode,
                  onEnter: applyAndClose,
                  onEscape: applyAndClose,
                  onTab: applyAndClose,
                  onShiftTab: applyAndClose,
                  onSubmit: handleSubmit,
                  onClickOutside: applyAndClose,
                }}
              >
                <RecordInlineCellEditMode>
                  <FieldInput />
                </RecordInlineCellEditMode>
              </FieldInputEventContext.Provider>
            )}
          </StyledAnchor>
        </RecordInlineCellContext.Provider>
      </FieldContext.Provider>
    </RecordFieldComponentInstanceContext.Provider>
  );
};
