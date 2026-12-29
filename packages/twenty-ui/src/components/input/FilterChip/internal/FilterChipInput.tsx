import { Input } from '@ui/primitives/input/Input/Input';
import { InputGroup } from '@ui/primitives/input/InputGroup/InputGroup';

import styles from '../FilterChip.module.scss';
import { type FilterChipInputProps } from '../types/FilterChipInputProps';

export const FilterChipInput = ({
  className,
  value,
  placeholder,
  onKeyDown,
  onMouseDown,
  onFocus,
  ...props
}: FilterChipInputProps) => {
  const handleMouseDown: FilterChipInputProps['onMouseDown'] = (event) => {
    onMouseDown?.(event);

    const input = event.currentTarget;

    if (document.activeElement !== input) {
      event.preventDefault();
      input.focus();
    }
  };

  const handleFocus: FilterChipInputProps['onFocus'] = (event) => {
    onFocus?.(event);
    event.currentTarget.select();
  };

  const handleKeyDown: FilterChipInputProps['onKeyDown'] = (event) => {
    onKeyDown?.(event);

    // Enter and Escape also confirm or cancel an IME composition.
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === 'Enter' || event.key === 'Escape') {
      event.currentTarget.blur();
    }
  };

  return (
    <InputGroup
      size="sm"
      className={styles.input}
      data-value={value === '' ? (placeholder ?? '') : value}
    >
      <Input
        {...props}
        className={className}
        value={value}
        placeholder={placeholder}
        onKeyDown={handleKeyDown}
        onMouseDown={handleMouseDown}
        onFocus={handleFocus}
      />
    </InputGroup>
  );
};
