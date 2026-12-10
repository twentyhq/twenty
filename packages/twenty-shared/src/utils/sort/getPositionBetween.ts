import { isDefined } from '@/utils/validation/isDefined';

export const getPositionBetween = (
  prevPosition: number | null | undefined,
  nextPosition: number | null | undefined,
): number => {
  if (!isDefined(prevPosition) && isDefined(nextPosition)) {
    return nextPosition - 1;
  }
  if (isDefined(prevPosition) && !isDefined(nextPosition)) {
    return prevPosition + 1;
  }
  if (isDefined(prevPosition) && isDefined(nextPosition)) {
    if (prevPosition === nextPosition) {
      return prevPosition - 1;
    }
    return (prevPosition + nextPosition) / 2;
  }
  return 0;
};
