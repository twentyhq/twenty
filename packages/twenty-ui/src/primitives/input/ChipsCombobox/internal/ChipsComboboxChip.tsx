import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type MouseEvent } from 'react';

import { IconX } from '@ui/icon';
import { Chip } from '@ui/primitives/data-display/Chip/Chip';
import { Button } from '@ui/primitives/input/Button/Button';

import styles from '../ChipsCombobox.module.scss';
import { type ChipsComboboxChipProps } from '../types/ChipsComboboxChipProps';
import { useChipsComboboxContextOrThrow } from './useChipsComboboxContextOrThrow';

const CHIPS_COMBOBOX_CHIP_MAX_WIDTH = 240;

export const ChipsComboboxChip = ({
  chipKey,
  removeLabel,
  isInvalid = false,
  selectOnClick = true,
  maxWidth = CHIPS_COMBOBOX_CHIP_MAX_WIDTH,
  className,
  children,
  onMouseDown,
  onClick,
  ...props
}: ChipsComboboxChipProps) => {
  const {
    inputRef,
    disabled,
    readOnly,
    selectedChipKeys,
    selectChip,
    toggleChipSelection,
    extendChipSelectionTo,
    removeChip,
  } = useChipsComboboxContextOrThrow();

  const isInteractive = !disabled && !readOnly;

  const isSelectionClick = (event: MouseEvent<HTMLDivElement>) =>
    selectOnClick || event.shiftKey || event.metaKey || event.ctrlKey;

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event);

    if (!isInteractive || !isSelectionClick(event)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);

    if (!isInteractive || !isSelectionClick(event)) {
      return;
    }

    event.stopPropagation();
    inputRef.current?.focus();

    if (event.shiftKey) {
      extendChipSelectionTo(chipKey);
      return;
    }

    if (event.metaKey || event.ctrlKey) {
      toggleChipSelection(chipKey);
      return;
    }

    selectChip(chipKey);
  };

  const handleRemoveClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    removeChip(chipKey);
    inputRef.current?.focus();
  };

  return (
    <Chip
      {...props}
      size="sm"
      variant="soft"
      clickable={isInteractive && selectOnClick}
      maxWidth={maxWidth}
      className={clsx(styles.chip, className)}
      data-chip-key={chipKey}
      data-selected={selectedChipKeys.includes(chipKey) || undefined}
      data-invalid={isInvalid || undefined}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      endElement={
        !readOnly &&
        isNonEmptyString(removeLabel) && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={styles.remove}
            aria-label={removeLabel}
            disabled={disabled}
            onClick={handleRemoveClick}
            startIcon={<IconX aria-hidden="true" />}
          />
        )
      }
    >
      {children}
    </Chip>
  );
};
