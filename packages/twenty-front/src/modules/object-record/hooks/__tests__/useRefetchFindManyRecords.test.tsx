import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { hasFetchedMoreRecordsFamilyState } from '@/object-record/states/hasFetchedMoreRecordsFamilyState';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: jest.fn(),
}));

const FIRST_PAGE_RECORD_COUNT = 60;

const buildPeopleConnection = (recordCount: number) => ({
  edges: Array.from({ length: recordCount }, (_, index) => ({
    node: { id: `person-${index}` },
    cursor: `cursor-${index}`,
  })),
  pageInfo: { endCursor: `cursor-${recordCount - 1}`, hasNextPage: false },
});

const buildPeopleObservableQuery = ({
  fetchPolicy = 'cache-first',
  cachedRecordCount,
  cachedRecordCountAfterRefetch = cachedRecordCount,
}: {
  fetchPolicy?: string;
  cachedRecordCount: number;
  cachedRecordCountAfterRefetch?: number;
}) => ({
  options: { fetchPolicy },
  variables: { limit: FIRST_PAGE_RECORD_COUNT },
  getCurrentResult: jest
    .fn()
    .mockReturnValueOnce({
      data: { people: buildPeopleConnection(cachedRecordCount) },
    })
    .mockReturnValue({
      data: { people: buildPeopleConnection(cachedRecordCountAfterRefetch) },
    }),
});

describe('useRefetchFindManyRecords', () => {
  const mockApolloClient = {
    refetchQueries: jest.fn(),
    query: jest.fn(),
    writeQuery: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useApolloCoreClient).mockReturnValue(mockApolloClient as never);
  });

  const getOnQueryUpdated = async () => {
    const store = createStore();

    store.set(
      hasFetchedMoreRecordsFamilyState.atomFamily(
        getQueryIdentifier({
          objectNameSingular: 'person',
          limit: FIRST_PAGE_RECORD_COUNT,
        }),
      ),
      true,
    );

    const { result } = renderHook(
      () =>
        useRefetchFindManyRecords({
          objectMetadataNameSingular: 'person',
          objectMetadataNamePlural: 'people',
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <Provider store={store}>{children}</Provider>
        ),
      },
    );

    await result.current.refetchFindManyRecords();

    return mockApolloClient.refetchQueries.mock.calls[0][0].onQueryUpdated;
  };

  it('does not refetch skipped queries', async () => {
    const onQueryUpdated = await getOnQueryUpdated();

    expect(
      onQueryUpdated(
        buildPeopleObservableQuery({
          fetchPolicy: 'standby',
          cachedRecordCount: 0,
        }),
      ),
    ).toBe(false);
  });

  it('lets Apollo refetch a query that holds only its first page', async () => {
    const onQueryUpdated = await getOnQueryUpdated();

    expect(
      onQueryUpdated(
        buildPeopleObservableQuery({
          cachedRecordCount: FIRST_PAGE_RECORD_COUNT,
        }),
      ),
    ).toBe(true);
    expect(mockApolloClient.query).not.toHaveBeenCalled();
  });

  it('refetches every record a scrolled query has loaded', async () => {
    mockApolloClient.query.mockResolvedValue({
      data: { people: buildPeopleConnection(120) },
    });

    const onQueryUpdated = await getOnQueryUpdated();

    await onQueryUpdated(
      buildPeopleObservableQuery({ cachedRecordCount: 120 }),
    );

    expect(mockApolloClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { limit: 120 },
        fetchPolicy: 'no-cache',
      }),
    );
    expect(
      mockApolloClient.writeQuery.mock.calls[0][0].data.people.edges,
    ).toHaveLength(120);
  });

  it('does not overwrite records loaded while the refetch was running', async () => {
    mockApolloClient.query.mockResolvedValue({
      data: { people: buildPeopleConnection(120) },
    });

    const onQueryUpdated = await getOnQueryUpdated();

    await onQueryUpdated(
      buildPeopleObservableQuery({
        cachedRecordCount: 120,
        cachedRecordCountAfterRefetch: 180,
      }),
    );

    expect(mockApolloClient.writeQuery).not.toHaveBeenCalled();
  });
});
