import { renderHook } from '@testing-library/react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { useIncrementalUpdateInboxThreadStatus } from '@/ai-chat/threads/hooks/useIncrementalUpdateInboxThreadStatus';
import { useIncrementalFetchAndMutateRecords } from '@/object-record/hooks/useIncrementalFetchAndMutateRecords';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

const mockUpdateInboxThreadStatus = jest.fn();
const mockRefetchFindManyRecords = jest.fn();
const mockRefetchAggregateQueries = jest.fn();
const mockIncrementalFetchAndMutate = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useUpdateInboxThreadStatus', () => ({
  useUpdateInboxThreadStatus: () => ({
    updateInboxThreadStatus: mockUpdateInboxThreadStatus,
  }),
}));
jest.mock('@/object-record/hooks/useRefetchFindManyRecords', () => ({
  useRefetchFindManyRecords: () => ({
    refetchFindManyRecords: mockRefetchFindManyRecords,
  }),
}));
jest.mock('@/object-record/hooks/useRefetchAggregateQueries', () => ({
  useRefetchAggregateQueries: () => ({
    refetchAggregateQueries: mockRefetchAggregateQueries,
  }),
}));
jest.mock('@/object-record/hooks/useIncrementalFetchAndMutateRecords');

const mockUseIncrementalFetchAndMutateRecords = jest.mocked(
  useIncrementalFetchAndMutateRecords,
);

const filter = { not: { id: { in: ['excluded-thread'] } } };

const renderIncrementalUpdateInboxThreadStatus = () =>
  renderHook(() => useIncrementalUpdateInboxThreadStatus({ filter })).result
    .current;

describe('useIncrementalUpdateInboxThreadStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseIncrementalFetchAndMutateRecords.mockReturnValue({
      incrementalFetchAndMutate: mockIncrementalFetchAndMutate,
      progress: { displayType: 'number' },
      isProcessing: false,
      updateProgress: jest.fn(),
      cancel: jest.fn(),
    });
  });

  it('updates every page of matching threads by id, then refreshes the list and counts', async () => {
    mockIncrementalFetchAndMutate.mockImplementation(
      async (mutateRecordsBatch) => {
        for (const recordIds of [['thread-1', 'thread-2'], ['thread-3']]) {
          await mutateRecordsBatch({
            recordIds,
            totalFetchedCount: 3,
            totalCount: 3,
            abortSignal: new AbortController().signal,
          });
        }
      },
    );

    const { incrementalUpdateInboxThreadStatus } =
      renderIncrementalUpdateInboxThreadStatus();

    await incrementalUpdateInboxThreadStatus({
      action: AgentChatInboxAction.ARCHIVE,
      isInChannel: true,
    });

    expect(mockUseIncrementalFetchAndMutateRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        filter,
        recordGqlFields: { id: true },
        fetchPolicy: 'network-only',
      }),
    );
    expect(mockUpdateInboxThreadStatus.mock.calls).toEqual([
      [
        {
          threadIds: ['thread-1', 'thread-2'],
          action: AgentChatInboxAction.ARCHIVE,
          isInChannel: true,
        },
      ],
      [
        {
          threadIds: ['thread-3'],
          action: AgentChatInboxAction.ARCHIVE,
          isInChannel: true,
        },
      ],
    ]);
    expect(mockRefetchFindManyRecords).toHaveBeenCalledTimes(1);
    expect(mockRefetchAggregateQueries).toHaveBeenCalledWith({
      objectMetadataNamePlural: 'inboxThreads',
    });
  });

  it('refreshes the list and counts when loading a page fails', async () => {
    mockIncrementalFetchAndMutate.mockRejectedValue(new Error('Network'));

    const { incrementalUpdateInboxThreadStatus } =
      renderIncrementalUpdateInboxThreadStatus();

    await expect(
      incrementalUpdateInboxThreadStatus({
        action: AgentChatInboxAction.READ,
        isInChannel: false,
      }),
    ).rejects.toThrow('Network');

    expect(mockRefetchFindManyRecords).toHaveBeenCalledTimes(1);
    expect(mockRefetchAggregateQueries).toHaveBeenCalledTimes(1);
  });
});
