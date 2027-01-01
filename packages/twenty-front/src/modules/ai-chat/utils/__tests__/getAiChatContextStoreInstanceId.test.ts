import { getAiChatContextStoreInstanceId } from '@/ai-chat/utils/getAiChatContextStoreInstanceId';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';

describe('getAiChatContextStoreInstanceId', () => {
  it('should follow the side panel when the chat takes a page', () => {
    expect(
      getAiChatContextStoreInstanceId({
        aiChatPagePanePosition: 'second',
        isSplitViewOpen: true,
        isSidePanelOpened: true,
        currentSidePanelPageId: 'side-panel-page-1',
      }),
    ).toBe('side-panel-page-1');
  });

  it('should follow the focused page when the chat sits in the side panel', () => {
    expect(
      getAiChatContextStoreInstanceId({
        aiChatPagePanePosition: null,
        isSplitViewOpen: true,
        isSidePanelOpened: true,
        currentSidePanelPageId: 'side-panel-page-1',
      }),
    ).toBe(MAIN_CONTEXT_STORE_INSTANCE_ID);
  });

  it.each([
    { aiChatPagePanePosition: 'second', otherPanePosition: 'first' },
    { aiChatPagePanePosition: 'first', otherPanePosition: 'second' },
  ] as const)(
    'should follow the $otherPanePosition pane when the chat takes the $aiChatPagePanePosition one',
    ({ aiChatPagePanePosition, otherPanePosition }) => {
      expect(
        getAiChatContextStoreInstanceId({
          aiChatPagePanePosition,
          isSplitViewOpen: true,
          isSidePanelOpened: false,
          currentSidePanelPageId: undefined,
        }),
      ).toBe(otherPanePosition);
    },
  );

  it('should stay on the chat page when it has no other pane and no side panel', () => {
    expect(
      getAiChatContextStoreInstanceId({
        aiChatPagePanePosition: 'first',
        isSplitViewOpen: false,
        isSidePanelOpened: false,
        currentSidePanelPageId: undefined,
      }),
    ).toBe(MAIN_CONTEXT_STORE_INSTANCE_ID);
  });
});
