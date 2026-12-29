import { render, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';

import { InboxThreadInboxCommand } from '@/command-menu-item/engine-command/record/components/InboxThreadInboxCommand';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const mockExecuteAiChatThreadStatusAction = jest.fn();
const mockIncrementalUpdateInboxThreadStatus = jest.fn();
const mockUseIncrementalUpdateInboxThreadStatus = jest.fn();
const mockResetRecordSelection = jest.fn();
const mockUseHeadlessCommandContextApi = jest.fn();

jest.mock(
  '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi',
  () => ({
    useHeadlessCommandContextApi: () => mockUseHeadlessCommandContextApi(),
  }),
);
jest.mock('@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction', () => ({
  useExecuteAiChatThreadStatusAction: () => ({
    executeAiChatThreadStatusAction: mockExecuteAiChatThreadStatusAction,
  }),
}));
jest.mock(
  '@/ai-chat/threads/hooks/useIncrementalUpdateInboxThreadStatus',
  () => ({
    useIncrementalUpdateInboxThreadStatus: (
      ...args: Parameters<typeof mockUseIncrementalUpdateInboxThreadStatus>
    ) => {
      mockUseIncrementalUpdateInboxThreadStatus(...args);

      return {
        incrementalUpdateInboxThreadStatus:
          mockIncrementalUpdateInboxThreadStatus,
      };
    },
  }),
);
jest.mock(
  '@/object-record/record-selection/hooks/useResetRecordSelection',
  () => ({
    useResetRecordSelection: () => ({
      resetRecordSelection: mockResetRecordSelection,
    }),
  }),
);

const renderInboxThreadInboxCommand = () => {
  const Wrapper = getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] });

  return render(
    <InboxThreadInboxCommand action={AgentChatInboxAction.ARCHIVE} />,
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Wrapper>
          <CommandComponentInstanceContext.Provider
            value={{ instanceId: 'inbox-thread-command' }}
          >
            {children}
          </CommandComponentInstanceContext.Provider>
        </Wrapper>
      ),
    },
  );
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('updates every thread matching the view when all rows are selected', async () => {
  const graphqlFilter = { not: { id: { in: ['excluded-thread'] } } };

  mockUseHeadlessCommandContextApi.mockReturnValue({
    contextStoreInstanceId: 'context-store',
    recordIndexId: 'record-index',
    targetedRecordsRule: {
      mode: 'exclusion',
      excludedRecordIds: ['excluded-thread'],
    },
    selectedRecords: [],
    graphqlFilter,
  });

  renderInboxThreadInboxCommand();

  await waitFor(() =>
    expect(mockIncrementalUpdateInboxThreadStatus).toHaveBeenCalledWith({
      action: AgentChatInboxAction.ARCHIVE,
      isInChannel: false,
    }),
  );
  expect(mockUseIncrementalUpdateInboxThreadStatus).toHaveBeenCalledWith({
    filter: graphqlFilter,
  });
  expect(mockResetRecordSelection).toHaveBeenCalledTimes(1);
  expect(mockExecuteAiChatThreadStatusAction).not.toHaveBeenCalled();
});

it('updates only the checked threads when rows are picked one by one', async () => {
  mockUseHeadlessCommandContextApi.mockReturnValue({
    contextStoreInstanceId: 'context-store',
    recordIndexId: 'record-index',
    targetedRecordsRule: {
      mode: 'selection',
      selectedRecordIds: ['thread-1', 'thread-2'],
    },
    selectedRecords: [{ id: 'thread-1' }, { id: 'thread-2' }],
    graphqlFilter: { id: { in: ['thread-1', 'thread-2'] } },
  });

  renderInboxThreadInboxCommand();

  await waitFor(() =>
    expect(mockExecuteAiChatThreadStatusAction).toHaveBeenCalledWith({
      threadIds: ['thread-1', 'thread-2'],
      action: AgentChatInboxAction.ARCHIVE,
      isInChannel: false,
    }),
  );
  expect(mockIncrementalUpdateInboxThreadStatus).not.toHaveBeenCalled();
  expect(mockResetRecordSelection).not.toHaveBeenCalled();
});
