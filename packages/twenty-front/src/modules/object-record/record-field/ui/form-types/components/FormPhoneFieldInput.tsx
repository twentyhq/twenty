import {
  FormCallingCodeSelectInput,
  type FormCallingCodeSelectInputUpdatedValue,
} from '@/object-record/record-field/ui/form-types/components/FormCallingCodeSelectInput';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormNestedFieldInputContainer } from '@/object-record/record-field/ui/form-types/components/FormNestedFieldInputContainer';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useFormCategorySelectOptions } from '@/object-record/record-field/ui/form-types/hooks/useFormCategorySelectOptions';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type FieldPhonesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { Field } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

type FormPhoneFieldInputProps = {
  label?: string;
  defaultValue?: FieldPhonesValue;
  onChange: (value: FieldPhonesValue) => void;
  VariablePicker?: VariablePickerComponent;
  readonly?: boolean;
  subFieldPlaceholders?: Partial<Record<keyof FieldPhonesValue, string>>;
  categories?: FieldMetadataCategoryOption[];
};

export const FormPhoneFieldInput = ({
  label,
  defaultValue,
  onChange,
  readonly,
  VariablePicker,
  subFieldPlaceholders,
  categories = [],
}: FormPhoneFieldInputProps) => {
  const { t } = useLingui();
  const categoryOptions = useFormCategorySelectOptions(categories);

  const handleCallingCodeChange = (
    newValue: FormCallingCodeSelectInputUpdatedValue,
  ) => {
    onChange({
      primaryPhoneCountryCode: newValue.countryCode,
      primaryPhoneCallingCode: newValue.callingCode,
      primaryPhoneNumber: defaultValue?.primaryPhoneNumber ?? '',
      primaryPhoneCategory: defaultValue?.primaryPhoneCategory,
    });
  };

  const handleNumberChange = (number: string) => {
    onChange({
      primaryPhoneCountryCode: defaultValue?.primaryPhoneCountryCode ?? '',
      primaryPhoneCallingCode: defaultValue?.primaryPhoneCallingCode ?? '',
      primaryPhoneNumber: number,
      primaryPhoneCategory: defaultValue?.primaryPhoneCategory,
    });
  };

  const handleCategoryChange = (category: string | null) => {
    onChange({
      primaryPhoneCountryCode: defaultValue?.primaryPhoneCountryCode ?? '',
      primaryPhoneCallingCode: defaultValue?.primaryPhoneCallingCode ?? '',
      primaryPhoneNumber: defaultValue?.primaryPhoneNumber ?? '',
      primaryPhoneCategory: category,
    });
  };

  return (
    <FormFieldInputContainer>
      {label && <Field.Label>{label}</Field.Label>}
      <FormNestedFieldInputContainer>
        <FormCallingCodeSelectInput
          label={t`Calling Code`}
          selectedCountryCode={defaultValue?.primaryPhoneCountryCode ?? ''}
          selectedCallingCode={defaultValue?.primaryPhoneCallingCode ?? ''}
          onChange={handleCallingCodeChange}
          readonly={readonly}
          VariablePicker={VariablePicker}
        />
        <FormTextFieldInput
          label={t`Phone Number`}
          defaultValue={defaultValue?.primaryPhoneNumber ?? ''}
          onChange={handleNumberChange}
          VariablePicker={VariablePicker}
          placeholder={
            subFieldPlaceholders?.primaryPhoneNumber ?? t`Enter phone number`
          }
          hint={t`Without calling code`}
          readonly={readonly}
        />
        {isNonEmptyArray(categoryOptions) && (
          <FormSelectFieldInput
            label={t`Category`}
            defaultValue={defaultValue?.primaryPhoneCategory ?? undefined}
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
