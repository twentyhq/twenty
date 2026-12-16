import { isNonEmptyString } from '@sniptt/guards';

import { Field } from '@ui/primitives/input/Field/Field';
import { Textarea } from '@ui/primitives/input/Textarea/Textarea';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './TextArea.module.scss';
import { type TextAreaProps } from './types/TextAreaProps';

export const TextArea = ({
  label,
  description,
  error,
  disabled,
  ...props
}: TextAreaProps) => {
  const hasError = isNonEmptyString(error);

  return (
    <Field.Root className={styles.root} invalid={hasError} disabled={disabled}>
      {isDefined(label) && <Field.Label>{label}</Field.Label>}
      <Textarea {...props} />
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
