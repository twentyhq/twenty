import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

const LOADED_THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const UNLOADED_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const SNOOZED_UNTIL = new Date('2026-12-12T09:00:00.000Z');

const mutate = jest.fn();
const enqueueToast = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ mutate }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast }),
}));

const renderUpdateChannelCopy = () => {
  const store = createStore();

  store.set(recordStoreFamilyState.atomFamily(LOADED_THREAD_ID), {
    __typename: 'AgentChatThread',
    id: LOADED_THREAD_ID,
    channelArchivedAt: null,
    channelSnoozedUntil: null,
  } as never);

  const { result } = renderHook(() => useUpdateAiChatThreadChannelCopy(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    ),
  });

  const readLoadedThread = () =>
    store.get(recordStoreFamilyState.atomFamily(LOADED_THREAD_ID));

  return { result, readLoadedThread };
};

describe('useUpdateAiChatThreadChannelCopy', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('snoozes every thread for the channel in one request', async () => {
    mutate.mockResolvedValue({ data: {} });
    const { result, readLoadedThread } = renderUpdateChannelCopy();

    await act(async () => {
      await result.current.updateAiChatThreadChannelCopy({
        threadIds: [LOADED_THREAD_ID, UNLOADED_THREAD_ID],
        change: {
          action: AgentChatInboxAction.SNOOZE,
          snoozedUntil: SNOOZED_UNTIL,
        },
      });
    });

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0].variables).toEqual({
      threadIds: [LOADED_THREAD_ID, UNLOADED_THREAD_ID],
      action: AgentChatInboxAction.SNOOZE,
      snoozedUntil: SNOOZED_UNTIL.toISOString(),
    });
    expect(readLoadedThread()).toMatchObject({
      channelArchivedAt: expect.any(String),
      channelSnoozedUntil: SNOOZED_UNTIL.toISOString(),
    });
  });

  it('puts the channel copy back and reports a refused change', async () => {
    mutate.mockRejectedValue(new Error('Network error'));
    const { result, readLoadedThread } = renderUpdateChannelCopy();

    await act(async () => {
      await result.current.updateAiChatThreadChannelCopy({
        threadIds: [LOADED_THREAD_ID],
        change: { action: AgentChatInboxAction.ARCHIVE },
      });
    });

    expect(readLoadedThread()).toMatchObject({
      channelArchivedAt: null,
      channelSnoozedUntil: null,
    });
    expect(enqueueToast).toHaveBeenCalledTimes(1);
  });
});
