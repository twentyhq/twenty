import { isFunction } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { flushSync } from 'react-dom';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { MOBILE_MEDIA_QUERY } from 'twenty-ui/utilities';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { canDisplaySplitView } from '@/pane-page/utils/canDisplaySplitView';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { shouldAnimatePaneNavigation } from '@/pane-page/utils/shouldAnimatePaneNavigation';

const canAnimateSplitView = (store: ReturnType<typeof useStore>) =>
  isFunction(document.startViewTransition) &&
  CSS.supports('selector(:active-view-transition-type(split-view))') &&
  CSS.supports('view-transition-class', 'split-pane') &&
  !window.matchMedia(doNotTranslate('(prefers-reduced-motion: reduce)'))
    .matches &&
  canDisplaySplitView({
    isMobile: window.matchMedia(MOBILE_MEDIA_QUERY).matches,
    isLayoutCustomizationModeEnabled: store.get(
      isLayoutCustomizationModeEnabledState.atom,
    ),
  });

export const navigateWithPaneTransition = async ({
  store,
  navigate,
}: {
  store: ReturnType<typeof useStore>;
  navigate: () => Promise<void>;
}) => {
  const pendingNavigation = store.get(pendingPanePageNavigationState.atom);
  const currentPanePageIds = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  )?.panePageIds;

  if (
    !isDefined(pendingNavigation) ||
    !shouldAnimatePaneNavigation({
      currentPanePageIds,
      destinationPanePageIds: pendingNavigation.destinationPanePageIds,
    }) ||
    !canAnimateSplitView(store)
  ) {
    return navigate();
  }

  const transition = document.startViewTransition({
    types: ['split-view'],
    update: () => {
      const isNavigationSuperseded =
        store.get(pendingPanePageNavigationState.atom) !== pendingNavigation;

      if (isNavigationSuperseded) {
        return;
      }

      return flushSync(navigate);
    },
  });

  try {
    await transition.ready;
  } catch {
    await transition.finished;
  }
};
