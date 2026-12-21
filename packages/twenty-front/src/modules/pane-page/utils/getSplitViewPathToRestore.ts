import { isNonEmptyString, isObject } from '@sniptt/guards';

export const getSplitViewPathToRestore = (locationState: unknown) =>
  isObject(locationState) &&
  'splitViewPathToRestore' in locationState &&
  isNonEmptyString(locationState.splitViewPathToRestore)
    ? locationState.splitViewPathToRestore
    : null;
