import { renderHook } from '@testing-library/react';

import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: jest.fn(() => ({ loading: false, records: [] })),
}));

const renderRecordsForSelect = ({
  objectNameSingular,
  Wrapper = getJestMetadataAndApolloMocksWrapper({}),
}: {
  objectNameSingular: string;
  Wrapper?: ReturnType<typeof getJestMetadataAndApolloMocksWrapper>;
}) =>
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
    .find((params) => !params.skip)?.filter;

describe('useRecordsForSelect', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('skips counts for selected and available records', () => {
    renderRecordsForSelect({ objectNameSingular: 'person' });

    expect(useFindManyRecords).toHaveBeenCalled();

    for (const [options] of jest.mocked(useFindManyRecords).mock.calls) {
      expect(options.shouldIncludeTotalCount).toBe(false);
    }
  });

  it('searches the sub-fields of a FULL_NAME label identifier', () => {
    renderRecordsForSelect({ objectNameSingular: 'person' });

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
    renderRecordsForSelect({ objectNameSingular: 'company' });

    expect(getRecordsToSelectFilter()).toEqual({
      or: [{ name: { ilike: '%ada%' } }],
    });
  });

  it('searches the label identifier when it is not named name', () => {
    renderRecordsForSelect({ objectNameSingular: 'task' });

    expect(getRecordsToSelectFilter()).toEqual({
      or: [{ title: { ilike: '%ada%' } }],
    });
  });

  it('does not narrow the list when the label identifier is a UUID', () => {
    const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock().map(
      (objectMetadataItem) =>
        objectMetadataItem.nameSingular === 'company'
          ? {
              ...objectMetadataItem,
              labelIdentifierFieldMetadataId: getMockFieldMetadataItemOrThrow({
                objectMetadataItem,
                fieldName: 'id',
              }).id,
            }
          : objectMetadataItem,
    );

    renderRecordsForSelect({
      objectNameSingular: 'company',
      Wrapper: getJestMetadataAndApolloMocksWrapper({ objectMetadataItems }),
    });

    expect(getRecordsToSelectFilter()).toEqual({});
  });
});
