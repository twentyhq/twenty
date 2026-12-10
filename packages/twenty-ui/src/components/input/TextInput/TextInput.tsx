import { isNonEmptyString } from '@sniptt/guards';

import { Field } from '@ui/primitives/input/Field/Field';
import { Input } from '@ui/primitives/input/Input/Input';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { mergeClassNames } from '@ui/utilities/internal/mergeClassNames';

import styles from './TextInput.module.scss';
import { type TextInputProps } from './types/TextInputProps';

export const TextInput = ({
  label,
  description,
  error,
  disabled,
  className,
  ...props
}: TextInputProps) => {
  const hasError = isNonEmptyString(error);

  return (
    <Field.Root className={styles.root} invalid={hasError} disabled={disabled}>
      {isDefined(label) && <Field.Label>{label}</Field.Label>}
      <Input {...props} className={mergeClassNames(styles.input, className)} />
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
