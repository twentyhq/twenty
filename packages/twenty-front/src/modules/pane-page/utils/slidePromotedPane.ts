import { ANIMATION } from 'twenty-ui/theme';

export const slidePromotedPane = () => {
  const root = document.documentElement;
  const outgoingPaneWidth = getComputedStyle(
    root,
    '::view-transition-group(first-pane)',
  ).width;
  const startOffset = `calc(${outgoingPaneWidth} * var(--pane-direction))`;

  root.animate(
    { translate: [startOffset, '0px'] },
    {
      pseudoElement: '::view-transition-group(second-pane)',
      duration: ANIMATION.duration.normal * 1000,
      easing: 'ease-in-out',
    },
  );
};
