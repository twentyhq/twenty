import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { TextVariableEditor } from '@/object-record/record-field/ui/form-types/components/TextVariableEditor';
import { useMultiItemFieldEditor } from '@/object-record/record-field/ui/form-types/hooks/useMultiItemFieldEditor';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { Field } from 'twenty-ui/primitives/input';
import { parseMultiItemEditorContent } from '@/workflow/workflow-variables/utils/parseMultiItemEditorContent';
import { useId } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useLingui } from '@lingui/react/macro';
import { type VariableSelection } from '@/ui/input/types/VariableSelection';

type FormMultiTextFieldInputProps = {
  label?: string;
  defaultValue: string | undefined | null;
  onChange: (value: string) => void;
  readonly?: boolean;
  placeholder?: string;
  VariablePicker?: VariablePickerComponent;
};

export const FormMultiTextFieldInput = ({
  label,
  defaultValue,
  placeholder,
  onChange,
  readonly,
  VariablePicker,
}: FormMultiTextFieldInputProps) => {
  const { t } = useLingui();
  const instanceId = useId();

  const editor = useMultiItemFieldEditor({
    placeholder: placeholder ?? t`Enter values, comma-separated`,
    readonly,
    defaultValue,
    onUpdate: (editor) => {
      const jsonContent = editor.getJSON();
      const parsedContent = parseMultiItemEditorContent(jsonContent);

      onChange(parsedContent);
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

      <FormFieldInputRowContainer multiline={false}>
        <FormFieldInputInnerContainer
          formFieldInputInstanceId={instanceId}
          hasRightElement={isDefined(VariablePicker) && !readonly}
          multiline={false}
        >
          <TextVariableEditor
            editor={editor}
            multiline={false}
            readonly={readonly}
          />
        </FormFieldInputInnerContainer>

        {VariablePicker && !readonly ? (
          <VariablePicker
            instanceId={instanceId}
            multiline={false}
            onVariableSelect={handleVariableTagInsert}
          />
        ) : null}
      </FormFieldInputRowContainer>
    </FormFieldInputContainer>
  );
};
