export type NavigationMenuRowSnapshot = {
  key: string;
  element: HTMLElement;
  parentElement: HTMLElement | null;
  listElement: HTMLElement | null;
  ancestorRowKey: string | null;
  top: number;
  followingElement: HTMLElement | null;
  followingElementTop: number;
};
