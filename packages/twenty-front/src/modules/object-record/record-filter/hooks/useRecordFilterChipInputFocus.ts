import { type KeyboardEvent, useEffect } from 'react';

import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';

export const useRecordFilterChipInputFocus = (inputId: string) => {
  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();
  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();

  const takeKeyboardFocus = () =>
    pushFocusItemToFocusStack({
      focusId: inputId,
      component: {
        type: FocusComponentType.TEXT_INPUT,
        instanceId: inputId,
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysConflictingWithKeyboard: false,
      },
    });

  const releaseKeyboardFocus = () =>
    removeFocusItemFromFocusStackById({ focusId: inputId });

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.stopPropagation();
    }
  };

  useEffect(() => {
    const blurOnCanceledOutsidePress = (event: MouseEvent) => {
      const input = document.activeElement;

      if (
        !event.defaultPrevented ||
        !(input instanceof HTMLInputElement) ||
        input.id !== inputId
      ) {
        return;
      }

      const chip = input.closest('[role="group"][aria-label]') ?? input;

      if (event.target instanceof Node && !chip.contains(event.target)) {
        input.blur();
      }
    };

    window.addEventListener('mousedown', blurOnCanceledOutsidePress);

    return () =>
      window.removeEventListener('mousedown', blurOnCanceledOutsidePress);
  }, [inputId]);

  useEffect(
    () => () => {
      if (document.activeElement?.id !== inputId) {
        removeFocusItemFromFocusStackById({ focusId: inputId });
      }
    },
    [inputId, removeFocusItemFromFocusStackById],
  );

  return { takeKeyboardFocus, releaseKeyboardFocus, handleKeyDown };
};
