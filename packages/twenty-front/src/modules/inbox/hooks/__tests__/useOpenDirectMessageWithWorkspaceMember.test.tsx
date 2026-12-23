import { MockedProvider } from '@apollo/client/testing/react';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
import { useOpenDirectMessageWithWorkspaceMember } from '@/inbox/hooks/useOpenDirectMessageWithWorkspaceMember';
import { OpenDirectMessageDocument } from '~/generated-metadata/graphql';

const WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-0000000000aa';
const THREAD_ID = '20202020-0000-4000-8000-0000000000bb';

const mockHandleDirectMessageClick = jest.fn();
const mockEnqueueToast = jest.fn();

jest.mock('@/inbox/hooks/useInboxThreadClick', () => ({
  useInboxThreadClick: () => ({
    handleDirectMessageClick: mockHandleDirectMessageClick,
  }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

const openDirectMessage = async (
  response: { result: object } | { error: Error },
) => {
  const store = createStore();
  const { result } = renderHook(
    () => useOpenDirectMessageWithWorkspaceMember(),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <JotaiProvider store={store}>
          <MockedProvider
            mocks={[
              {
                request: {
                  query: OpenDirectMessageDocument,
                  variables: { workspaceMemberId: WORKSPACE_MEMBER_ID },
                },
                ...response,
              },
            ]}
          >
            {children}
          </MockedProvider>
        </JotaiProvider>
      ),
    },
  );

  await act(() =>
    result.current.openDirectMessageWithWorkspaceMember(WORKSPACE_MEMBER_ID),
  );

  return store;
};

describe('useOpenDirectMessageWithWorkspaceMember', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the direct message with its composer focused', async () => {
    const store = await openDirectMessage({
      result: { data: { openDirectMessage: THREAD_ID } },
    });

    expect(mockHandleDirectMessageClick).toHaveBeenCalledWith(THREAD_ID);
    expect(
      store.get(
        aiChatComposerShouldFocusFamilyState.atomFamily({
          threadId: THREAD_ID,
        }),
      ),
    ).toBe(true);
  });

  it('shows an error when the direct message cannot be opened', async () => {
    await openDirectMessage({ error: new Error('Not found') });

    expect(mockHandleDirectMessageClick).not.toHaveBeenCalled();
    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
  });
});
