import {
  type Control,
  type FieldPath,
  type FieldValues,
  useController,
} from 'react-hook-form';

import {
  SettingsTextInput,
  type SettingsTextInputProps,
} from '@/ui/input/components/SettingsTextInput';

type SettingsFormTextInputProps<
  TFieldValues extends FieldValues,
  TTransformedValues,
> = Omit<SettingsTextInputProps, 'value' | 'onChange' | 'onBlur' | 'error'> & {
  name: FieldPath<TFieldValues>;
  control: Control<TFieldValues, unknown, TTransformedValues>;
  parseValue?: (value: string) => unknown;
};

export const SettingsFormTextInput = <
  TFieldValues extends FieldValues,
  TTransformedValues,
>({
  name,
  control,
  parseValue,
  ...inputProps
}: SettingsFormTextInputProps<TFieldValues, TTransformedValues>) => {
  const { field, fieldState } = useController({ name, control });

  return (
    <SettingsTextInput
      // oxlint-disable-next-line react/jsx-props-no-spreading
      {...inputProps}
      value={field.value || ''}
      onChange={(value) =>
        field.onChange(parseValue ? parseValue(value) : value)
      }
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
};
