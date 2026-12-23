import { useDirection } from '@base-ui/react/direction-provider';
import { clamp } from '@base-ui/utils/clamp';
import { type KeyboardEvent } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

import { type ResizeHandleProps } from '../types/ResizeHandleProps';

import { useResizeHandlePointerInteraction } from './useResizeHandlePointerInteraction';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

type UseResizeHandleInteractionArgs = Required<
  Pick<
    ResizeHandleProps,
    'axis' | 'value' | 'min' | 'max' | 'step' | 'disabled'
  >
> &
  Pick<
    ResizeHandleProps,
    | 'direction'
    | 'onValueCommitted'
    | 'onResizeStart'
    | 'onResizeEnd'
    | 'onActivate'
    | 'onReset'
  > & {
    onValueChange: (value: number) => void;
    scale: number | (() => number);
    dragThreshold: number;
  };

export const useResizeHandleInteraction = ({
  axis,
  direction,
  value,
  onValueChange,
  onValueCommitted,
  onResizeStart,
  onResizeEnd,
  onActivate,
  onReset,
  scale,
  dragThreshold,
  min,
  max,
  step,
  disabled,
}: UseResizeHandleInteractionArgs) => {
  const textDirection = useDirection();
  const isReversed = isDefined(direction)
    ? direction === 'reverse'
    : axis === 'x' && textDirection === 'rtl';
  const { isPointerActive, ...pointerInteractionProps } =
    useResizeHandlePointerInteraction({
      axis,
      isReversed,
      value,
      onValueChange,
      onValueCommitted,
      onResizeStart,
      onResizeEnd,
      onActivate,
      onReset,
      scale,
      dragThreshold,
      min,
      max,
      disabled,
    });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const hasModifierKey = event.altKey || event.ctrlKey || event.metaKey;

    if (
      event.defaultPrevented ||
      disabled ||
      hasModifierKey ||
      isPointerActive()
    ) {
      return;
    }

    const actionByKey = new Map([
      [doNotTranslate('Enter'), onActivate],
      [' ', onActivate],
      [doNotTranslate('Delete'), onReset],
      [doNotTranslate('Backspace'), onReset],
    ]);
    const action = actionByKey.get(event.key);

    if (isDefined(action)) {
      event.preventDefault();
      event.stopPropagation();

      if (!event.repeat) {
        action();
      }

      return;
    }

    const forwardKey = doNotTranslate(
      axis === 'y' ? 'ArrowDown' : 'ArrowRight',
    );
    const backwardKey = doNotTranslate(axis === 'y' ? 'ArrowUp' : 'ArrowLeft');
    const increaseKey = isReversed ? backwardKey : forwardKey;
    const decreaseKey = isReversed ? forwardKey : backwardKey;
    const valueByKey = new Map([
      [increaseKey, value + step],
      [decreaseKey, value - step],
      [doNotTranslate('Home'), min],
      [doNotTranslate('End'), max],
    ]);
    const nextValue = valueByKey.get(event.key);

    if (!isDefined(nextValue)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const boundedValue = clamp(nextValue, min, max);

    if (boundedValue === value) {
      return;
    }

    onValueChange(boundedValue);
    onValueCommitted?.(boundedValue);
  };

  return { ...pointerInteractionProps, onKeyDown: handleKeyDown };
};
