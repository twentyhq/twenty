import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { Input } from '@ui/primitives/input/Input/Input';
import { mergeClassNames } from '@ui/utilities/internal/mergeClassNames';

import styles from '../ChipsCombobox.module.scss';
import { type ChipsComboboxInputProps } from '../types/ChipsComboboxInputProps';
import { useChipsComboboxContextOrThrow } from './useChipsComboboxContextOrThrow';

export const ChipsComboboxInput = ({
  ref,
  className,
  disabled,
  readOnly,
  onKeyDown,
  onMouseDown,
  onChange,
  onBlur,
  ...props
}: ChipsComboboxInputProps) => {
  const {
    inputRef,
    disabled: isRootDisabled,
    readOnly: isRootReadOnly,
    clearChipSelection,
    handleInputKeyDown,
  } = useChipsComboboxContextOrThrow();
  const mergedRef = useMergedRefs(inputRef, ref);

  return (
    <Input
      {...props}
      ref={mergedRef}
      variant="plain"
      disabled={disabled ?? isRootDisabled}
      readOnly={readOnly ?? isRootReadOnly}
      className={mergeClassNames(styles.input, className)}
      onKeyDown={(event) => {
        handleInputKeyDown(event);

        if (!event.defaultPrevented) {
          onKeyDown?.(event);
        }
      }}
      onMouseDown={(event) => {
        clearChipSelection();
        onMouseDown?.(event);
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
