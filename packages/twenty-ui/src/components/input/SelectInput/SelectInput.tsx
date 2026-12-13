import { isNonEmptyString } from '@sniptt/guards';

import { Field } from '@ui/primitives/input/Field/Field';
import { Select } from '@ui/primitives/input/Select/Select';
import { THEME_COMMON } from '@ui/theme/constants/ThemeCommon';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './SelectInput.module.scss';
import { type SelectInputProps } from './types/SelectInputProps';

export const SelectInput = <TValue extends string = string>({
  label,
  description,
  error,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  name,
  disabled,
  ...props
}: SelectInputProps<TValue>) => {
  const hasError = isNonEmptyString(error);

  return (
    <Field.Root className={styles.root} invalid={hasError} disabled={disabled}>
      {isDefined(label) && <Field.Label>{label}</Field.Label>}
      <Select.Root
        items={options}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(nextValue) => {
          if (isDefined(nextValue)) {
            onValueChange?.(nextValue);
          }
        }}
        name={name}
        form={props.form}
        disabled={disabled}
      >
        <Select.Trigger {...props}>
          <Select.Value placeholder={placeholder} />
          <Select.Icon />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            align="start"
            sideOffset={THEME_COMMON.spacingMultiplicator}
            alignItemWithTrigger={false}
          >
            <Select.Popup>
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {hasError ? (
        <Field.Error match>{error}</Field.Error>
      ) : (
        isDefined(description) && (
          <Field.Description>{description}</Field.Description>
        )
      )}
    </Field.Root>
  );
};
