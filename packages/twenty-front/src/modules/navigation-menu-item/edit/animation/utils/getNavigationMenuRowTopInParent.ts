export const getNavigationMenuRowTopInParent = (element: HTMLElement) =>
  element.getBoundingClientRect().top -
  (element.parentElement?.getBoundingClientRect().top ?? 0);
