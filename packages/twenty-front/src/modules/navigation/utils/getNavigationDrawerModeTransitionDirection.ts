import { type TextDirection } from 'twenty-shared/translations';

import { type NavigationDrawerModeTransitionDirection } from '@/navigation/types/NavigationDrawerModeTransitionDirection';

type GetNavigationDrawerModeTransitionDirectionParams = {
  previousPosition: number;
  nextPosition: number;
  textDirection: TextDirection;
};

export const getNavigationDrawerModeTransitionDirection = ({
  previousPosition,
  nextPosition,
  textDirection,
}: GetNavigationDrawerModeTransitionDirectionParams): NavigationDrawerModeTransitionDirection => {
  const isMovingForward = nextPosition > previousPosition;

  const isEnteringFromTheRight =
    textDirection === 'rtl' ? !isMovingForward : isMovingForward;

  return isEnteringFromTheRight ? 1 : -1;
};
