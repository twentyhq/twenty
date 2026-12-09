import { type PanePosition } from '@/pane-page/types/PanePosition';

export type PinnedCommandMenuItemsLayoutKey =
  | `page-header-${PanePosition}`
  | 'side-panel-footer';
