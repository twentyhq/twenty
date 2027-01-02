import { isNavigationModifierPressed } from '@/ui/navigation/utils/isNavigationModifierPressed';
import { type TriggerEventType } from '@/ui/navigation/types/TriggerEventType';
import { type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

type UseMouseDownNavigationProps = {
  to?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onBeforeNavigation?: () => void;
  triggerEvent?: TriggerEventType;
};

export const useMouseDownNavigation = ({
  to,
  onClick,
  onBeforeNavigation,
  triggerEvent = 'MOUSE_DOWN',
}: UseMouseDownNavigationProps) => {
  const navigate = useNavigate();

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (isNavigationModifierPressed(event)) {
      onBeforeNavigation?.();
      if (isDefined(onClick) && !isDefined(to)) {
        onClick(event);
      }
      // Don't prevent default for modifier keys to allow browser navigation
      return;
    }

    if (triggerEvent === 'CLICK') {
      onBeforeNavigation?.();
      if (isDefined(onClick)) {
        onClick(event);
      } else if (isDefined(to)) {
        navigate(to);
      }
    }

    // For regular clicks, prevent default to avoid double navigation
    event.preventDefault();
  };

  const handleMouseDown = (event: MouseEvent<HTMLElement>) => {
    if (triggerEvent === 'CLICK') {
      return;
    }

    if (isNavigationModifierPressed(event)) {
      return;
    }

    onBeforeNavigation?.();

    if (isDefined(onClick)) {
      onClick(event);
    } else if (isDefined(to)) {
      navigate(to);
    }
  };

  return {
    onClick: handleClick,
    onMouseDown: handleMouseDown,
  };
};
