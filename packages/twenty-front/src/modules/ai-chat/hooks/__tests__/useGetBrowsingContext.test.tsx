import { renderHook } from '@testing-library/react';

import { useGetBrowsingContext } from '@/ai-chat/hooks/useGetBrowsingContext';

const AGENT_ID = '11111111-1111-4111-8111-111111111111';
const THREAD_ID = '22222222-2222-4222-8222-222222222222';

const getBrowsingContextAt = (pathname: string, title = '') => {
  window.history.pushState(null, '', pathname);
  document.title = title;

  const { result } = renderHook(() => useGetBrowsingContext());

  return result.current.getBrowsingContext();
};

describe('useGetBrowsingContext', () => {
  afterEach(() => {
    window.history.pushState(null, '', '/');
    document.title = '';
  });

  it('sends the page path and title on pages without record context', () => {
    expect(
      getBrowsingContextAt(`/agent/${AGENT_ID}`, 'Slack Assistant'),
    ).toEqual({
      type: 'page',
      path: `/agent/${AGENT_ID}`,
      title: 'Slack Assistant',
    });
  });

  it('sends settings pages as pages', () => {
    expect(getBrowsingContextAt('/settings/members', 'Members')).toEqual({
      type: 'page',
      path: '/settings/members',
      title: 'Members',
    });
  });

  it('sends no context from the chat pages themselves', () => {
    expect(getBrowsingContextAt(`/inbox/${THREAD_ID}`)).toBeNull();
    expect(getBrowsingContextAt(`/chat/${THREAD_ID}`)).toBeNull();
  });
});
