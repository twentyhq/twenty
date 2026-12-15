import { NAVIGATION_MENU_ROW_ANIMATION_ID } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowAnimationId';

export const animateNavigationMenuRow = ({
  element,
  keyframes,
  durationInMs,
}: {
  element: HTMLElement;
  keyframes: Keyframe[];
  durationInMs: number;
}) => {
  const animation = element.animate(keyframes, {
    duration: durationInMs,
    easing: 'ease-in-out',
  });

  animation.id = NAVIGATION_MENU_ROW_ANIMATION_ID;
  animation.pause();
  requestAnimationFrame(() => {
    if (animation.playState === 'paused') {
      animation.play();
    }
  });
};
