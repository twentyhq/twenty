import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { ExportRecordsCommand } from '@/command-menu-item/engine-command/record/components/ExportRecordsCommand';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { render, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockAsyncDownload = jest.fn().mockResolvedValue(undefined);
const mockCancelAsyncDownload = jest.fn();
const mockSingleRecordDownload = jest.fn().mockResolvedValue(undefined);
const mockCancelSingleRecordDownload = jest.fn();
const mockObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');
let mockRecordIndexId: string | undefined;

jest.mock(
  '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi',
  () => ({
    useHeadlessCommandContextApi: () => ({
      objectMetadataItem: mockObjectMetadataItem,
      recordIndexId: mockRecordIndexId,
      selectedRecords: [{ id: 'selected-record' }],
    }),
  }),
);
jest.mock(
  '@/object-record/record-index/export/hooks/useRecordIndexAsyncExportRecords',
  () => ({
    useRecordIndexAsyncExportRecords: () => ({
      download: mockAsyncDownload,
      cancel: mockCancelAsyncDownload,
    }),
  }),
);
jest.mock('@/object-record/record-show/hooks/useExportSingleRecord', () => ({
  useExportSingleRecord: () => ({
    download: mockSingleRecordDownload,
    cancel: mockCancelSingleRecordDownload,
  }),
}));

const renderExport = ({
  isStrictMode = false,
}: { isStrictMode?: boolean } = {}) => {
  const Wrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
    onInitializeJotaiStore: (store) => {
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [],
      });
    },
  });
  return render(<ExportRecordsCommand />, {
    reactStrictMode: isStrictMode,
    wrapper: ({ children }: { children: ReactNode }) => (
      <Wrapper>
        <CommandComponentInstanceContext.Provider
          value={{ instanceId: 'export-command' }}
        >
          {children}
        </CommandComponentInstanceContext.Provider>
      </Wrapper>
    ),
  });
};

beforeEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
  mockRecordIndexId = 'record-index';
});

it('exports index records through the server', async () => {
  renderExport();
  await waitFor(() => expect(mockAsyncDownload).toHaveBeenCalledTimes(1));
  expect(mockSingleRecordDownload).not.toHaveBeenCalled();
});

it('keeps index export active through StrictMode remounts', async () => {
  const { unmount } = renderExport({ isStrictMode: true });

  await waitFor(() => expect(mockAsyncDownload).toHaveBeenCalledTimes(1));
  expect(mockCancelAsyncDownload).not.toHaveBeenCalled();

  unmount();

  await waitFor(() => expect(mockCancelAsyncDownload).toHaveBeenCalledTimes(1));
});

it('exports a single record through the server and cancels it on unmount', async () => {
  mockRecordIndexId = undefined;
  const { unmount } = renderExport();
  await waitFor(() =>
    expect(mockSingleRecordDownload).toHaveBeenCalledTimes(1),
  );
  expect(mockAsyncDownload).not.toHaveBeenCalled();

  unmount();

  await waitFor(() =>
    expect(mockCancelSingleRecordDownload).toHaveBeenCalledTimes(1),
  );
});
