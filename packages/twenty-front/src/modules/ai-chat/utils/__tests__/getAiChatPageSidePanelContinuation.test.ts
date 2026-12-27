import { getAiChatPageSidePanelContinuation } from '@/ai-chat/utils/getAiChatPageSidePanelContinuation';

const threadId = '6f0ea0a8-0d6f-4b0f-9c54-0d2b8a1f4c11';

it('keeps the chat closed when returning to the Inbox list from a split view', () => {
  expect(
    getAiChatPageSidePanelContinuation({
      previousPathname: `/objects/inboxThreads/split/object/inboxThread/${threadId}`,
      location: { pathname: '/objects/inboxThreads', state: null },
      isMobile: false,
      newAiChatThreadId: 'draft',
      isNewAiChatThreadReplySending: false,
    }),
  ).toEqual({ type: 'none' });
});

it('keeps the draft out of the side panel when opening the created thread', () => {
  expect(
    getAiChatPageSidePanelContinuation({
      previousPathname: '/inbox/new',
      location: { pathname: `/object/inboxThread/${threadId}`, state: null },
      isMobile: false,
      newAiChatThreadId: 'draft',
      isNewAiChatThreadReplySending: true,
    }),
  ).toEqual({ type: 'none' });
});
