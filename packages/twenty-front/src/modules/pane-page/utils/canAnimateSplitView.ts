import { isFunction } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { MOBILE_MEDIA_QUERY } from 'twenty-ui/utilities';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { canDisplaySplitView } from '@/pane-page/utils/canDisplaySplitView';

export const canAnimateSplitView = (store: ReturnType<typeof useStore>) =>
  isFunction(document.startViewTransition) &&
  'pseudoElement' in KeyframeEffect.prototype &&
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
