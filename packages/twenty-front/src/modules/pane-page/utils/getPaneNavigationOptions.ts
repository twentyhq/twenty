import { type useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigatorOptions } from '@/app/types/AppNavigatorOptions';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPaneNavigationOptions = ({
  store,
  options,
  destinationPanePosition,
}: {
  store: ReturnType<typeof useStore>;
  options: AppNavigatorOptions | undefined;
  destinationPanePosition: PanePosition;
}): AppNavigatorOptions | undefined => {
  const onDestinationPageInitialization =
    options?.onDestinationPageInitialization;

  if (!isDefined(onDestinationPageInitialization)) {
    return options;
  }

  return {
    ...options,
    // The app navigator guesses the page from the ids that changed, so it misses a page that is already open.
    onDestinationPageInitialization: (guessedDestinationPageId) =>
      onDestinationPageInitialization(
        store.get(pendingPanePageNavigationState.atom)?.destinationPanePageIds[
          destinationPanePosition
        ] ?? guessedDestinationPageId,
      ),
  };
};
