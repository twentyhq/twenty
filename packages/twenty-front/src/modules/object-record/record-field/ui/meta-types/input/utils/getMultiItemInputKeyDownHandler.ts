import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { type KeyboardEvent } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';

type MultiItemInputKeyHandlers = {
  onEnter?: () => void;
  onEscape?: () => void;
  shouldPreventTabNavigation?: boolean;
};

export const getMultiItemInputKeyDownHandler =
  ({
    onEnter,
    onEscape,
    shouldPreventTabNavigation,
  }: MultiItemInputKeyHandlers) =>
  (event: KeyboardEvent<HTMLInputElement>) => {
    const hasUnsupportedModifier =
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.shiftKey && event.key !== Key.Tab);

    if (isKeyboardEventComposing(event.nativeEvent) || hasUnsupportedModifier) {
      return;
    }

    if (event.key === Key.Tab) {
      if (shouldPreventTabNavigation) {
        event.preventDefault();
      }

      return;
    }

    const handler =
      event.key === Key.Enter
        ? onEnter
        : event.key === Key.Escape
          ? onEscape
          : undefined;

    if (!isDefined(handler)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    handler();
  };
