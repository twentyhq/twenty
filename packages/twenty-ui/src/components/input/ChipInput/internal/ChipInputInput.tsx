import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { clsx } from 'clsx';

import { Input } from '@ui/primitives/input/Input/Input';

import styles from '../ChipInput.module.scss';
import { type ChipInputInputProps } from '../types/ChipInputInputProps';
import { useChipInputContext } from './useChipInputContext';

export const ChipInputInput = ({
  ref,
  className,
  disabled,
  readOnly,
  onKeyDown,
  onChange,
  onBlur,
  ...props
}: ChipInputInputProps) => {
  const {
    inputRef,
    disabled: isRootDisabled,
    readOnly: isRootReadOnly,
    clearChipSelection,
    handleInputKeyDown,
  } = useChipInputContext();
  const mergedRef = useMergedRefs(inputRef, ref);

  return (
    <Input
      {...props}
      ref={mergedRef}
      variant="plain"
      hasFocusRing={false}
      disabled={disabled ?? isRootDisabled}
      readOnly={readOnly ?? isRootReadOnly}
      className={clsx(styles.input, className)}
      onKeyDown={(event) => {
        if (handleInputKeyDown(event)) {
          event.preventDefault();
          return;
        }

        onKeyDown?.(event);
      }}
      onChange={(event) => {
        clearChipSelection();
        onChange?.(event);
      }}
      onBlur={(event) => {
        clearChipSelection();
        onBlur?.(event);
      }}
    />
  );
};
