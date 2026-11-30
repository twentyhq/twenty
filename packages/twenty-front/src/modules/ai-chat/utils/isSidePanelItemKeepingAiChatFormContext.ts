import { isDefined } from 'twenty-shared/utils';

import { isSidePanelItemShowingAiChat } from '@/ai-chat/utils/isSidePanelItemShowingAiChat';
import { COMMAND_MENU_SIDE_PANEL_PAGES } from '@/side-panel/constants/CommandMenuSidePanelPages';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

export const isSidePanelItemKeepingAiChatFormContext = (
  sidePanelItem: SidePanelNavigationStackItem | undefined,
): boolean =>
  isDefined(sidePanelItem) &&
  (COMMAND_MENU_SIDE_PANEL_PAGES.includes(sidePanelItem.page) ||
    isSidePanelItemShowingAiChat(sidePanelItem));
