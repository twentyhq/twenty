import { useMemo } from 'react';

import { FormMultiSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type FieldMultiSelectValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useCountries } from '@/ui/input/components/internal/hooks/useCountries';
import { type IconComponentProps } from 'twenty-ui/icon';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const FormCountryMultiSelectInput = ({
  onChange,
  defaultValue,
  readonly = false,
  VariablePicker,
}: {
  onChange: (value: string | FieldMultiSelectValue) => void;
  defaultValue?: string | FieldMultiSelectValue;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
}) => {
  const countries = useCountries();

  const options: SelectOption[] = useMemo(
    () =>
      countries.map<SelectOption>(({ countryName, Flag }) => ({
        label: countryName,
        value: countryName,
        Icon: (props: IconComponentProps) =>
          Flag({ width: props.size, height: props.size }),
      })),
    [countries],
  );

  const onCountryChange = (value: string | FieldMultiSelectValue) => {
    if (readonly) {
      return;
    }

    if (value === null) {
      onChange('');
    } else {
      onChange(value);
    }
  };

  return (
    <FormMultiSelectFieldInput
      onChange={onCountryChange}
      options={options}
      defaultValue={defaultValue}
      readonly={readonly}
      VariablePicker={VariablePicker}
    />
  );
};
