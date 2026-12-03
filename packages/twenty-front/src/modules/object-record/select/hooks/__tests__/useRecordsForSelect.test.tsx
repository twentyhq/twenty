import { renderHook } from '@testing-library/react';

import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: jest.fn(() => ({ loading: false, records: [] })),
}));

const Wrapper = getJestMetadataAndApolloMocksWrapper({});

const renderRecordsForSelect = (objectNameSingular: string) =>
  renderHook(
    () =>
      useRecordsForSelect({
        searchFilterText: 'ada',
        selectedIds: [],
        objectNameSingular,
        allowRequestsToTwentyIcons: false,
      }),
    { wrapper: Wrapper },
  );

const getRecordsToSelectFilter = () =>
  jest
    .mocked(useFindManyRecords)
    .mock.calls.map(([params]) => params)
    .find((params) => params.skip !== true)?.filter;

describe('useRecordsForSelect', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('searches the sub-fields of a FULL_NAME label identifier', () => {
    renderRecordsForSelect('person');

    expect(getRecordsToSelectFilter()).toEqual({
      or: [
        {
          or: [
            { name: { firstName: { ilike: '%ada%' } } },
            { name: { lastName: { ilike: '%ada%' } } },
          ],
        },
      ],
    });
  });

  it('searches a TEXT label identifier directly', () => {
    renderRecordsForSelect('company');

    expect(getRecordsToSelectFilter()).toEqual({
      or: [{ name: { ilike: '%ada%' } }],
    });
  });

  it('searches the label identifier when it is not named name', () => {
    renderRecordsForSelect('task');

    expect(getRecordsToSelectFilter()).toEqual({
      or: [{ title: { ilike: '%ada%' } }],
    });
  });
});
