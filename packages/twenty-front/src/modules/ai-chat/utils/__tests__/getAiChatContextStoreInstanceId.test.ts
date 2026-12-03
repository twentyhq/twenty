import { getAiChatContextStoreInstanceId } from '@/ai-chat/utils/getAiChatContextStoreInstanceId';

describe('getAiChatContextStoreInstanceId', () => {
  it('should follow the side panel when the chat takes the whole page', () => {
    expect(
      getAiChatContextStoreInstanceId({
        isOnAiChatPage: true,
        isSidePanelOpened: true,
        currentSidePanelPageId: 'side-panel-page-1',
        mainContextStoreInstanceId: 'main-pane-page',
      }),
    ).toBe('side-panel-page-1');
  });

  it('should follow the main page when the chat sits in the side panel', () => {
    expect(
      getAiChatContextStoreInstanceId({
        isOnAiChatPage: false,
        isSidePanelOpened: true,
        currentSidePanelPageId: 'side-panel-page-1',
        mainContextStoreInstanceId: 'main-pane-page',
      }),
    ).toBe('main-pane-page');
  });

  it('should follow the main page when the chat page has no side panel open', () => {
    expect(
      getAiChatContextStoreInstanceId({
        isOnAiChatPage: true,
        isSidePanelOpened: false,
        currentSidePanelPageId: undefined,
        mainContextStoreInstanceId: 'main-pane-page',
      }),
    ).toBe('main-pane-page');
  });
});
