import { resolvePath } from 'react-router-dom';

import { getAiChatPagePanePosition } from '@/ai-chat/utils/getAiChatPagePanePosition';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';

const NEW_AI_CHAT_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const INBOX_THREAD_ID = '20202020-0000-4000-8000-0000000000aa';

const createPane = (
  pathname: string,
): Pick<PaneContextValue, 'getLocation' | 'panePosition'> => ({
  panePosition: 'second',
  getLocation: () => resolvePath(pathname),
});

describe('getAiChatPagePanePosition', () => {
  it.each(['/inbox/new', `/object/inboxThread/${INBOX_THREAD_ID}`])(
    'should give the pane whose page is the chat %s',
    (pathname) => {
      expect(
        getAiChatPagePanePosition({
          pane: createPane(pathname),
          newAiChatThreadId: NEW_AI_CHAT_THREAD_ID,
        }),
      ).toBe('second');
    },
  );

  it('should give no pane when the chat is a part of another page', () => {
    expect(
      getAiChatPagePanePosition({
        pane: createPane('/object/company/acme'),
        newAiChatThreadId: NEW_AI_CHAT_THREAD_ID,
      }),
    ).toBeNull();
  });

  it('should give no pane when the chat sits outside the panes', () => {
    expect(
      getAiChatPagePanePosition({
        pane: null,
        newAiChatThreadId: NEW_AI_CHAT_THREAD_ID,
      }),
    ).toBeNull();
  });
});
