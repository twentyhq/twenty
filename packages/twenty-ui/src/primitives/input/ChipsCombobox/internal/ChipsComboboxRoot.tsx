import { useDirection } from '@base-ui/react/direction-provider';
import { useRender } from '@base-ui/react/use-render';
import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type KeyboardEvent, type MouseEvent, useRef } from 'react';

import { VisuallyHidden } from '@ui/primitives/accessibility/components/VisuallyHidden';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import styles from '../ChipsCombobox.module.scss';
import { type ChipsComboboxRootProps } from '../types/ChipsComboboxRootProps';
import { ChipsComboboxContext } from './ChipsComboboxContext';
import { useChipsComboboxSelection } from './useChipsComboboxSelection';

const IME_PROCESS_KEY_CODE = 229;
const RIGHT_TO_LEFT_KEY_BY_KEY: Record<string, string | undefined> = {
  ArrowLeft: doNotTranslate('ArrowRight'),
  ArrowRight: doNotTranslate('ArrowLeft'),
};

export const ChipsComboboxRoot = ({
  chipKeys,
  onRemoveChips,
  selection,
  onSelectionChange,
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
}: ChipsComboboxRootProps) => {
  const direction = useDirection();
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
  } = useChipsComboboxSelection({
    chipKeys,
    onRemoveChips,
    controlledSelection: selection,
    onSelectionChange,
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
      event.nativeEvent.keyCode === IME_PROCESS_KEY_CODE ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }

    const keyDownResult = handleKeyDown({
      key:
        direction === 'rtl'
          ? (RIGHT_TO_LEFT_KEY_BY_KEY[event.key] ?? event.key)
          : event.key,
      isShiftPressed: event.shiftKey,
      isRepeat: event.repeat,
      isInputEmpty: !isNonEmptyString(inputElement.value),
      isCaretAtStart:
        inputElement.selectionStart === 0 && inputElement.selectionEnd === 0,
    });

    if (!keyDownResult.isHandled) {
      return;
    }

    event.preventDefault();
    scrollChipIntoView(keyDownResult.focusChipKey);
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
    <ChipsComboboxContext.Provider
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
    </ChipsComboboxContext.Provider>
  );
};
