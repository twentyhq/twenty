import {
  type Control,
  type FieldPath,
  type FieldValues,
  useController,
} from 'react-hook-form';

import { TextInput } from '@/ui/input/components/TextInput';

type SettingsAdminAiFormTextInputProps<TFieldValues extends FieldValues> = {
  name: FieldPath<TFieldValues>;
  control: Control<TFieldValues>;
  label?: string;
  placeholder?: string;
  type?: 'password';
};

export const SettingsAdminAiFormTextInput = <TFieldValues extends FieldValues>({
  name,
  control,
  label,
  placeholder,
  type,
}: SettingsAdminAiFormTextInputProps<TFieldValues>) => {
  const { field, fieldState } = useController({ name, control });

  return (
    <TextInput
      label={label}
      placeholder={placeholder}
      type={type}
      value={field.value}
      onChange={field.onChange}
      fullWidth
      error={fieldState.error?.message}
    />
  );
};
