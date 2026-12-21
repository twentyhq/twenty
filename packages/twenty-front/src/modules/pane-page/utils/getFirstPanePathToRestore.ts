import { isNonEmptyString, isObject } from '@sniptt/guards';

export const getFirstPanePathToRestore = (locationState: unknown) =>
  isObject(locationState) &&
  'firstPanePathToRestore' in locationState &&
  isNonEmptyString(locationState.firstPanePathToRestore)
    ? locationState.firstPanePathToRestore
    : null;
