import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconCheck } from 'twenty-ui/icon';
import { Field } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RecordFormFieldInput } from '@/object-record/record-form/components/RecordFormFieldInput';
import { getRecordFormFieldInputInstanceId } from '@/object-record/record-form/utils/getRecordFormFieldInputInstanceId';

const StyledEditor = styled.div`
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const TEXT_ENTRY_SELECTOR = doNotTranslate(
  'input, textarea, [contenteditable]',
);

const FOCUSABLE_ELEMENT_SELECTOR = doNotTranslate('button, [tabindex="0"]');

const focusFirstFocusableElement = (container: HTMLElement | null) =>
  (
    container?.querySelector<HTMLElement>(TEXT_ENTRY_SELECTOR) ??
    container?.querySelector<HTMLElement>(FOCUSABLE_ELEMENT_SELECTOR)
  )?.focus();

type AiChatApprovalRecordChangeFormEditorProps = {
  formInstanceId: string;
  fieldDefinition: FieldDefinition<FieldMetadata>;
  defaultValue: JsonValue;
  onChange: (value: JsonValue) => void;
  onDone: () => void;
};

export const AiChatApprovalRecordChangeFormEditor = ({
  formInstanceId,
  fieldDefinition,
  defaultValue,
  onChange,
  onDone,
}: AiChatApprovalRecordChangeFormEditorProps) => {
  const { t } = useLingui();
  const fieldLabel = fieldDefinition.label;

  return (
    <>
      <StyledEditor
        role="group"
        aria-label={fieldLabel}
        ref={focusFirstFocusableElement}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onDone();
          }
        }}
      >
        <RecordFieldComponentInstanceContext.Provider
          value={{
            instanceId: getRecordFormFieldInputInstanceId({
              formInstanceId,
              fieldMetadataId: fieldDefinition.fieldMetadataId,
            }),
          }}
        >
          <Field.Root>
            <RecordFormFieldInput
              field={{ ...fieldDefinition, label: '' }}
              defaultValue={defaultValue}
              onChange={onChange}
              onClear={() => onChange(null)}
            />
          </Field.Root>
        </RecordFieldComponentInstanceContext.Provider>
      </StyledEditor>
      <LightIconButton
        size="sm"
        emphasis="subtle"
        aria-label={t`Done editing ${fieldLabel}`}
        tooltip={t`Done`}
        onClick={onDone}
      >
        <IconCheck />
      </LightIconButton>
    </>
  );
};
