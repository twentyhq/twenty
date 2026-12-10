import { NAVIGATION_MENU_ROW_ANIMATION_ID } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowAnimationId';

export const isNavigationMenuRowAnimating = (element: HTMLElement) =>
  element
    .getAnimations()
    .some((animation) => animation.id === NAVIGATION_MENU_ROW_ANIMATION_ID);
