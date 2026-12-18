import { act, renderHook } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { useProjectAiChatThreadToUrl } from '@/ai-chat/hooks/useProjectAiChatThreadToUrl';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';

const navigateAppMock = jest.fn();

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => navigateAppMock,
}));

const THREAD_A = '11111111-1111-4111-8111-111111111111';

describe('useProjectAiChatThreadToUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState(null, '', '/');
  });

  it('keeps the composer open when selecting a draft', () => {
    window.history.pushState(null, '', '/inbox/new');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChatInbox,
      { threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT },
      undefined,
      { replace: true, state: null },
    );
  });

  it('replaces the composer with the thread record after the first message', () => {
    window.history.pushState(
      { usr: { returnLocation: '/objects/people' } },
      '',
      `/inbox/${AI_CHAT_NEW_THREAD_PATH_SEGMENT}`,
    );

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.RecordShowPage,
      { objectNameSingular: 'inboxThread', objectRecordId: THREAD_A },
      undefined,
      { replace: true, state: { returnLocation: '/objects/people' } },
    );
  });

  it('should read the entry state as it is when called, not when rendered', () => {
    window.history.pushState(null, '', '/chat');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    window.history.pushState(
      { usr: { returnLocation: '/objects/companies' } },
      '',
      '/chat',
    );

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChat,
      { threadId: THREAD_A },
      undefined,
      { replace: true, state: { returnLocation: '/objects/companies' } },
    );
  });

  it('should leave the url alone outside the chat page', () => {
    window.history.pushState(null, '', '/objects/companies');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).not.toHaveBeenCalled();
  });
});
