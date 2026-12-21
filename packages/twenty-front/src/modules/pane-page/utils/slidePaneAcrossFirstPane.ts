import { ANIMATION } from 'twenty-ui/theme';

export const slidePaneAcrossFirstPane = ({
  startSide,
}: {
  startSide: 'after-first-pane' | 'over-first-pane';
}) => {
  const root = document.documentElement;
  const firstPaneWidth = getComputedStyle(
    root,
    '::view-transition-group(first-pane)',
  ).width;
  const startOffsetSign = startSide === 'after-first-pane' ? 1 : -1;
  const startOffset = `calc(${firstPaneWidth} * var(--pane-direction) * ${startOffsetSign})`;

  root.animate(
    { translate: [startOffset, '0px'] },
    {
      pseudoElement: '::view-transition-group(second-pane)',
      duration: ANIMATION.duration.normal * 1000,
      easing: 'ease-in-out',
    },
  );
};
