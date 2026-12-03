import { isDefined } from 'twenty-shared/utils';

export const getAiChatContextStoreInstanceId = ({
  isOnAiChatPage,
  isSidePanelOpened,
  currentSidePanelPageId,
  mainContextStoreInstanceId,
}: {
  isOnAiChatPage: boolean;
  isSidePanelOpened: boolean;
  currentSidePanelPageId: string | undefined;
  mainContextStoreInstanceId: string;
}): string =>
  isOnAiChatPage && isSidePanelOpened && isDefined(currentSidePanelPageId)
    ? currentSidePanelPageId
    : mainContextStoreInstanceId;
