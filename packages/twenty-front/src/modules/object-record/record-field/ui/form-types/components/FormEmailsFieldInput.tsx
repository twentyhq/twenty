import { createFieldValueFromEmails } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromEmails';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormNestedFieldInputContainer } from '@/object-record/record-field/ui/form-types/components/FormNestedFieldInputContainer';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useFormCategorySelectOptions } from '@/object-record/record-field/ui/form-types/hooks/useFormCategorySelectOptions';
import { getPrimaryEmailCategory } from '@/object-record/record-field/ui/form-types/utils/getPrimaryEmailCategory';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { Field } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

type FormEmailsFieldInputProps = {
  label?: string;
  defaultValue?: FieldEmailsValue;
  onChange: (value: FieldEmailsValue) => void;
  VariablePicker?: VariablePickerComponent;
  readonly?: boolean;
  subFieldPlaceholders?: Partial<Record<keyof FieldEmailsValue, string>>;
  isPrimaryEmailOnly?: boolean;
  categories?: FieldMetadataCategoryOption[];
};

export const FormEmailsFieldInput = ({
  label,
  defaultValue,
  onChange,
  readonly,
  VariablePicker,
  subFieldPlaceholders,
  isPrimaryEmailOnly = false,
  categories = [],
}: FormEmailsFieldInputProps) => {
  const { t } = useLingui();
  const categoryOptions = useFormCategorySelectOptions(categories);

  const primaryEmail = defaultValue?.primaryEmail ?? '';
  const primaryEmailCategory = getPrimaryEmailCategory(defaultValue);

  const getEmailsValue = ({
    email,
    category,
  }: {
    email: string;
    category: string | null | undefined;
  }): FieldEmailsValue =>
    createFieldValueFromEmails(
      isNonEmptyString(email)
        ? [{ email, ...(isNonEmptyString(category) && { category }) }]
        : [],
    );

  const handleChange = (email: string) => {
    onChange(getEmailsValue({ email, category: primaryEmailCategory }));
  };

  const handleCategoryChange = (category: string | null) => {
    onChange(getEmailsValue({ email: primaryEmail, category }));
  };

  if (isPrimaryEmailOnly) {
    return (
      <FormTextFieldInput
        label={label}
        defaultValue={defaultValue?.primaryEmail}
        onChange={handleChange}
        placeholder={subFieldPlaceholders?.primaryEmail ?? t`Email`}
        readonly={readonly}
        VariablePicker={VariablePicker}
      />
    );
  }

  return (
    <FormFieldInputContainer>
      {label ? <Field.Label>{label}</Field.Label> : null}
      <FormNestedFieldInputContainer>
        <FormTextFieldInput
          label={t`Primary Email`}
          defaultValue={defaultValue?.primaryEmail}
          onChange={handleChange}
          placeholder={subFieldPlaceholders?.primaryEmail ?? t`Primary Email`}
          readonly={readonly}
          VariablePicker={VariablePicker}
        />
        {isNonEmptyArray(categoryOptions) && (
          <FormSelectFieldInput
            label={t`Category`}
            defaultValue={primaryEmailCategory ?? undefined}
            onChange={handleCategoryChange}
            options={categoryOptions}
            isNullable
            placeholder={t`No category`}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        )}
      </FormNestedFieldInputContainer>
    </FormFieldInputContainer>
  );
};
