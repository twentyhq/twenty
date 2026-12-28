import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';

export const getAiChatPanePathname = (pane: PaneContextValue | null) =>
  pane?.getLocation()?.pathname ?? window.location.pathname;
