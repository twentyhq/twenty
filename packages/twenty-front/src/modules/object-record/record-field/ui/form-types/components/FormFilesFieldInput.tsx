import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { TextVariableEditor } from '@/object-record/record-field/ui/form-types/components/TextVariableEditor';
import { useTextVariableEditor } from '@/object-record/record-field/ui/form-types/hooks/useTextVariableEditor';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { Field } from 'twenty-ui/primitives/input';
import { useId } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { turnIntoEmptyStringIfWhitespacesOnly } from '~/utils/string/turnIntoEmptyStringIfWhitespacesOnly';
import { useLingui } from '@lingui/react/macro';
import { type VariableSelection } from '@/ui/input/types/VariableSelection';

type FormFilesFieldInputProps = {
  label?: string;
  error?: string;
  defaultValue: string | null | undefined | unknown;
  onChange: (value: string | null) => void;
  onBlur?: () => void;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
  placeholder?: string;
};

export const FormFilesFieldInput = ({
  label,
  error,
  defaultValue,
  placeholder,
  onChange,
  onBlur,
  readonly,
  VariablePicker,
}: FormFilesFieldInputProps) => {
  const { t } = useLingui();
  const instanceId = useId();

  const stringDefaultValue =
    typeof defaultValue === 'string'
      ? defaultValue
      : defaultValue
        ? JSON.stringify(defaultValue)
        : undefined;

  const editor = useTextVariableEditor({
    placeholder: placeholder ?? t`Enter files as JSON array`,
    multiline: true,
    readonly,
    defaultValue: stringDefaultValue,
    onUpdate: (editor) => {
      const text = turnIntoEmptyStringIfWhitespacesOnly(editor.getText());

      if (text === '') {
        onChange(null);

        return;
      }

      onChange(text);
    },
  });

  const handleVariableTagInsert = ({
    rawVariableName,
  }: Pick<VariableSelection, 'rawVariableName'>) => {
    if (!isDefined(editor)) {
      throw new Error(
        doNotTranslate(
          'Expected the editor to be defined when a variable is selected',
        ),
      );
    }

    editor.chain().focus().insertVariableTag(rawVariableName).run();
  };

  if (!isDefined(editor)) {
    return null;
  }

  return (
    <FormFieldInputContainer>
      {label ? <Field.Label>{label}</Field.Label> : null}

      <FormFieldInputRowContainer multiline>
        <FormFieldInputInnerContainer
          formFieldInputInstanceId={instanceId}
          hasRightElement={isDefined(VariablePicker) && !readonly}
          multiline
          onBlur={onBlur}
        >
          <TextVariableEditor editor={editor} multiline readonly={readonly} />
        </FormFieldInputInnerContainer>

        {VariablePicker && !readonly && (
          <VariablePicker
            instanceId={instanceId}
            multiline
            onVariableSelect={handleVariableTagInsert}
          />
        )}
      </FormFieldInputRowContainer>
      {error && <Field.Error match>{error}</Field.Error>}
    </FormFieldInputContainer>
  );
};
