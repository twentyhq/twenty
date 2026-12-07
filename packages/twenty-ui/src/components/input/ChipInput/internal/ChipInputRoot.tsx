import { useRender } from '@base-ui/react/use-render';
import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type KeyboardEvent, type MouseEvent, useRef } from 'react';

import { VisuallyHidden } from '@ui/primitives/accessibility/components/VisuallyHidden';

import styles from '../ChipInput.module.scss';
import { type ChipInputRootProps } from '../types/ChipInputRootProps';
import { ChipInputContext } from './ChipInputContext';
import { useChipInputSelection } from './useChipInputSelection';

export const ChipInputRoot = ({
  chipKeys,
  onRemoveChips,
  getSelectionAnnouncement,
  getRemovalAnnouncement,
  disabled = false,
  readOnly = false,
  render,
  ref,
  className,
  children,
  onMouseDown,
  ...props
}: ChipInputRootProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRefs(rootRef, ref);
  const {
    announcement,
    selectedChipKeys,
    selectChip,
    toggleChipSelection,
    extendChipSelectionTo,
    clearChipSelection,
    removeChips,
    handleKeyDown,
  } = useChipInputSelection({
    chipKeys,
    onRemoveChips,
    getSelectionAnnouncement,
    getRemovalAnnouncement,
  });

  const scrollChipIntoView = (chipKey: string | null) => {
    const chipElements =
      rootRef.current?.querySelectorAll<HTMLElement>('[data-chip-key]') ?? [];

    Array.from(chipElements)
      .find((chipElement) => chipElement.dataset.chipKey === chipKey)
      ?.scrollIntoView({ block: 'nearest' });
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const inputElement = event.currentTarget;
    const isPopupEscape =
      event.key === 'Escape' &&
      inputElement.getAttribute('aria-expanded') === 'true';

    if (
      disabled ||
      readOnly ||
      isPopupEscape ||
      event.nativeEvent.isComposing ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return false;
    }

    const keyDownResult = handleKeyDown({
      key: event.key,
      isShiftPressed: event.shiftKey,
      isRepeat: event.repeat,
      isInputEmpty: !isNonEmptyString(inputElement.value),
      isCaretAtStart:
        inputElement.selectionStart === 0 && inputElement.selectionEnd === 0,
    });

    if (!keyDownResult.isHandled) {
      return false;
    }

    scrollChipIntoView(keyDownResult.focusChipKey);

    return true;
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event);

    if (disabled || event.target !== event.currentTarget) {
      return;
    }

    event.preventDefault();
    inputRef.current?.focus();
  };

  const element = useRender({
    render,
    ref: mergedRef,
    props: {
      role: 'group',
      ...props,
      'data-disabled': disabled || undefined,
      className: clsx(styles.root, className),
      onMouseDown: handleMouseDown,
      children: (
        <>
          {children}
          <VisuallyHidden role="status">{announcement}</VisuallyHidden>
        </>
      ),
    },
  });

  return (
    <ChipInputContext.Provider
      value={{
        inputRef,
        disabled,
        readOnly,
        selectedChipKeys,
        selectChip,
        toggleChipSelection,
        extendChipSelectionTo,
        clearChipSelection,
        removeChip: (chipKey) => removeChips([chipKey]),
        handleInputKeyDown,
      }}
    >
      {element}
    </ChipInputContext.Provider>
  );
};
