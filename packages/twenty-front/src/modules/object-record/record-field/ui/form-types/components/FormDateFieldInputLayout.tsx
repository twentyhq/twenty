import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { VariableChipStandalone } from '@/object-record/record-field/ui/form-types/components/VariableChipStandalone';
import { type useFormDateFieldDraft } from '@/object-record/record-field/ui/form-types/hooks/useFormDateFieldDraft';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { type FormFieldInputVariant } from '@/ui/input/types/FormFieldInputVariant';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { OverlayContainer } from '@/ui/layout/overlay/components/OverlayContainer';
import { FloatingPortal } from '@floating-ui/react';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Field } from 'twenty-ui/primitives/input';

const StyledDatePickerInputWrapper = styled.div`
  display: flex;
  flex: 1;
  min-width: 0;
`;

type FormDateFieldInputLayoutProps = {
  draft: Pick<
    ReturnType<typeof useFormDateFieldDraft>,
    | 'instanceId'
    | 'draftValue'
    | 'datePickerWrapperRef'
    | 'refs'
    | 'floatingStyles'
    | 'clearDate'
    | 'insertVariable'
  >;
  input: ReactNode;
  picker: ReactNode;
  isPickerVisible: boolean;
  pickerClickOutsideId: string;
  label?: string;
  VariablePicker?: VariablePickerComponent;
  readonly?: boolean;
  variant: FormFieldInputVariant;
};

export const FormDateFieldInputLayout = ({
  draft,
  input,
  picker,
  isPickerVisible,
  pickerClickOutsideId,
  label,
  VariablePicker,
  readonly,
  variant,
}: FormDateFieldInputLayoutProps) => (
  <FormFieldInputContainer>
    {label ? <Field.Label>{label}</Field.Label> : null}

    <FormFieldInputRowContainer>
      <StyledDatePickerInputWrapper ref={draft.datePickerWrapperRef}>
        <FormFieldInputInnerContainer
          ref={draft.refs.setReference}
          formFieldInputInstanceId={draft.instanceId}
          enableGlobalEscapeHotkeysConflictingWithKeyboard={false}
          hasRightElement={isDefined(VariablePicker) && !readonly}
          variant={variant}
        >
          {draft.draftValue.type === 'static' ? (
            input
          ) : (
            <VariableChipStandalone
              rawVariableName={draft.draftValue.value}
              onRemove={readonly ? undefined : draft.clearDate}
            />
          )}
        </FormFieldInputInnerContainer>
      </StyledDatePickerInputWrapper>
      {isPickerVisible ? (
        <FloatingPortal>
          <div
            data-floating-ui-viewport
            ref={draft.refs.setFloating}
            style={draft.floatingStyles}
            data-click-outside-id={pickerClickOutsideId}
          >
            <OverlayContainer>{picker}</OverlayContainer>
          </div>
        </FloatingPortal>
      ) : null}
      {VariablePicker && !readonly ? (
        <VariablePicker
          instanceId={draft.instanceId}
          onVariableSelect={draft.insertVariable}
        />
      ) : null}
    </FormFieldInputRowContainer>
  </FormFieldInputContainer>
);
