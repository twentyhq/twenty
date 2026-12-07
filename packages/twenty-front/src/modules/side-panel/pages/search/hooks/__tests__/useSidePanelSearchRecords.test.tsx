import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { useObjectRecordSearchRecords } from '@/object-record/hooks/useObjectRecordSearchRecords';
import { useSidePanelSearchRecords } from '@/side-panel/pages/search/hooks/useSidePanelSearchRecords';

jest.mock('@/side-panel/hooks/useSearchableObjectNameSingulars', () => ({
  useSearchableObjectNameSingulars: () => ['person'],
}));
jest.mock('@/object-record/hooks/useObjectRecordSearchRecords', () => ({
  useObjectRecordSearchRecords: jest.fn(),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <ToastProvider>{children}</ToastProvider>
);

describe('useSidePanelSearchRecords', () => {
  it('fetches the next page once while it is still loading', async () => {
    let resolveFetchMore: () => void = () => {};
    const fetchMoreRecords = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveFetchMore = resolve;
        }),
    );

    jest.mocked(useObjectRecordSearchRecords).mockReturnValue({
      loading: false,
      searchRecords: [],
      error: undefined,
      hasNextPage: true,
      fetchMoreRecords,
    });

    const { result } = renderHook(() => useSidePanelSearchRecords(), {
      wrapper: Wrapper,
    });

    act(() => {
      void result.current.fetchMoreSearchRecords();
    });
    expect(result.current.isFetchingMoreRecords).toBe(true);

    act(() => {
      void result.current.fetchMoreSearchRecords();
    });
    expect(fetchMoreRecords).toHaveBeenCalledTimes(1);

    await act(async () => resolveFetchMore());
    expect(result.current.isFetchingMoreRecords).toBe(false);

    act(() => {
      void result.current.fetchMoreSearchRecords();
    });
    expect(fetchMoreRecords).toHaveBeenCalledTimes(2);
  });
});
