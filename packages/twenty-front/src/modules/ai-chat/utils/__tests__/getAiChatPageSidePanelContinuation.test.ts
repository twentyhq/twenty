import { getAiChatPageSidePanelContinuation } from '@/ai-chat/utils/getAiChatPageSidePanelContinuation';

const THREAD_ID = '6f0ea0a8-0d6f-4b0f-9c54-0d2b8a1f4c11';
const OTHER_THREAD_ID = '1b6e9b8a-2f0e-4f7a-8a65-3c1f1f0b2a77';
const NEW_AI_CHAT_THREAD_ID = '9d3c7a41-5e2b-4c8f-a1d6-7b0e2f4c9a13';
const INBOX_RECORD_ROUTE_OBJECT_NAMES = {
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
};

const getContinuation = (pathname: string) =>
  getAiChatPageSidePanelContinuation({
    previousPathname: `/object/inboxThread/${THREAD_ID}`,
    location: { pathname, state: null },
    isMobile: false,
    newAiChatThreadId: NEW_AI_CHAT_THREAD_ID,
    inboxRecordRouteObjectNames: INBOX_RECORD_ROUTE_OBJECT_NAMES,
    isNewAiChatThreadReplySending: false,
  });

describe('getAiChatPageSidePanelContinuation', () => {
  it.each(['/objects/inboxThreads', `/object/inboxThread/${OTHER_THREAD_ID}`])(
    'keeps the chat out of the side panel when moving to the inbox thread route %s',
    (pathname) => {
      expect(getContinuation(pathname)).toEqual({ type: 'none' });
    },
  );

  it('continues the chat in the side panel when leaving the inbox', () => {
    expect(getContinuation('/objects/companies')).toEqual({
      type: 'continueInSidePanel',
      threadId: THREAD_ID,
    });
  });
});
