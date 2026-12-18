import { isString } from '@sniptt/guards';

const PROMOTED_PANE_GROUP = '::view-transition-group(second-pane)';

export const animatePromotedPaneWithoutResizing = () => {
  for (const { effect } of document.getAnimations()) {
    if (
      !(effect instanceof KeyframeEffect) ||
      effect.pseudoElement !== PROMOTED_PANE_GROUP
    ) {
      continue;
    }

    const keyframes = effect.getKeyframes();
    const isRightToLeft = document.documentElement.matches(':dir(rtl)');
    const hasSnapshotGeometry = keyframes.every(
      ({ transform, width }) => isString(transform) && isString(width),
    );

    if (!hasSnapshotGeometry) {
      return;
    }

    effect.setKeyframes(
      keyframes.map(({ transform, width, easing }) => ({
        transform,
        translate: isRightToLeft ? `calc(${width} - 100%)` : 'none',
        easing,
      })),
    );

    return;
  }
};
