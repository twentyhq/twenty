import { type SearchCursor } from 'src/engine/core-modules/search/types/search-cursor.type';
import {
  compareSearchRecords,
  type SearchRecordPosition,
} from 'src/engine/core-modules/search/utils/compare-search-records';
import {
  computeSearchCursorFilter,
  type SearchCursorFilter,
} from 'src/engine/core-modules/search/utils/compute-search-cursor-filter';

const buildRecord = (
  objectNameSingular: string,
  recordIdSuffix: string,
  tsRankCD: number,
  tsRank = tsRankCD,
): SearchRecordPosition => ({
  objectNameSingular,
  recordId: `00000000-0000-4000-8000-${recordIdSuffix.padStart(12, '0')}`,
  tsRankCD,
  tsRank,
});

const toCursor = (record: SearchRecordPosition): SearchCursor => ({
  lastRanks: { tsRankCD: record.tsRankCD, tsRank: record.tsRank },
  lastObjectNameSingular: record.objectNameSingular,
  lastRecordId: record.recordId,
});

// Same semantics as the SQL built by SearchService.computeCursorWhereCondition.
const matchesCursorFilter = (
  record: SearchRecordPosition,
  cursorFilter: SearchCursorFilter,
) => {
  switch (cursorFilter.type) {
    case 'excludeObject':
      return false;
    case 'includeAllRecords':
      return true;
    case 'includeRecordsAfterRanks': {
      const { lastRanks, rankTies } = cursorFilter;

      if (record.tsRankCD !== lastRanks.tsRankCD) {
        return record.tsRankCD < lastRanks.tsRankCD;
      }

      if (record.tsRank !== lastRanks.tsRank) {
        return record.tsRank < lastRanks.tsRank;
      }

      if (rankTies === 'include' || rankTies === 'exclude') {
        return rankTies === 'include';
      }

      return record.recordId > rankTies.afterRecordId;
    }
  }
};

// Each object is queried on its own with limit + 1, then merged and cut to limit.
const fetchPage = ({
  records,
  limit,
  cursor,
}: {
  records: SearchRecordPosition[];
  limit: number;
  cursor?: SearchCursor;
}) => {
  const objectNameSingulars = [
    ...new Set(records.map((record) => record.objectNameSingular)),
  ];

  const candidates = objectNameSingulars.flatMap((objectNameSingular) => {
    const cursorFilter: SearchCursorFilter = cursor
      ? computeSearchCursorFilter({ cursor, objectNameSingular })
      : { type: 'includeAllRecords' };

    return records
      .filter(
        (record) =>
          record.objectNameSingular === objectNameSingular &&
          matchesCursorFilter(record, cursorFilter),
      )
      .sort(compareSearchRecords)
      .slice(0, limit + 1);
  });

  return {
    page: candidates.sort(compareSearchRecords).slice(0, limit),
    hasNextPage: candidates.length > limit,
  };
};

const fetchAllPages = (records: SearchRecordPosition[], limit: number) => {
  const fetchedRecords: SearchRecordPosition[] = [];
  let cursor: SearchCursor | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const result = fetchPage({ records, limit, cursor });

    fetchedRecords.push(...result.page);
    hasNextPage = result.hasNextPage;
    cursor = toCursor(result.page[result.page.length - 1]);
  }

  return fetchedRecords;
};

describe('computeSearchCursorFilter', () => {
  const personCursor = toCursor(buildRecord('person', '1', 0.1));
  const companyCursor = toCursor(buildRecord('company', '5', 0.3, 0.2));

  it('excludes objects ranked entirely before the cursor', () => {
    expect(
      computeSearchCursorFilter({
        cursor: companyCursor,
        objectNameSingular: 'person',
      }),
    ).toEqual({ type: 'excludeObject' });
  });

  it('includes every record of a lower-priority object, whatever its text relevance', () => {
    expect(
      computeSearchCursorFilter({
        cursor: personCursor,
        objectNameSingular: 'account',
      }),
    ).toEqual({ type: 'includeAllRecords' });
  });

  it('continues after the last record within the same object', () => {
    expect(
      computeSearchCursorFilter({
        cursor: companyCursor,
        objectNameSingular: 'company',
      }),
    ).toEqual({
      type: 'includeRecordsAfterRanks',
      lastRanks: companyCursor.lastRanks,
      rankTies: { afterRecordId: companyCursor.lastRecordId },
    });
  });

  it.each([
    ['account', 'exclude'],
    ['zoo', 'include'],
  ])(
    'resolves rank ties of %s against a company cursor by object name',
    (objectNameSingular, rankTies) => {
      expect(
        computeSearchCursorFilter({
          cursor: companyCursor,
          objectNameSingular,
        }),
      ).toEqual({
        type: 'includeRecordsAfterRanks',
        lastRanks: companyCursor.lastRanks,
        rankTies,
      });
    },
  );

  describe('pagination', () => {
    const records = [
      buildRecord('person', 'a1', 0.1),
      buildRecord('person', 'a2', 0.1),
      buildRecord('person', 'a3', 0.3),
      buildRecord('company', 'b1', 0.2),
      buildRecord('company', 'b2', 0.5),
      buildRecord('company', 'b3', 0.3, 0.2),
      buildRecord('company', 'b4', 0.3, 0.2),
      buildRecord('account', 'c1', 0.3, 0.2),
      buildRecord('account', 'c2', 0.9),
      buildRecord('account', 'c3', 0.05),
      buildRecord('opportunity', 'd1', 0.7),
      buildRecord('note', 'e1', 0.6),
      buildRecord('note', 'e2', 0.6),
      buildRecord('note', 'e3', 0.8),
      buildRecord('task', 'f1', 0.95),
      buildRecord('task', 'f2', 0.1),
    ];

    const expectedRecordIds = [...records]
      .sort(compareSearchRecords)
      .map(({ recordId }) => recordId);

    it('orders the full result by priority, then relevance', () => {
      expect(expectedRecordIds.map((recordId) => recordId.slice(-2))).toEqual([
        'a3',
        'a1',
        'a2',
        'c2',
        'b2',
        'c1',
        'b3',
        'b4',
        'b1',
        'c3',
        'd1',
        'e3',
        'e1',
        'e2',
        'f1',
        'f2',
      ]);
    });

    it.each([1, 2, 3, 4, 5, 7, records.length])(
      'returns every record exactly once with a page size of %i',
      (limit) => {
        expect(
          fetchAllPages(records, limit).map(({ recordId }) => recordId),
        ).toEqual(expectedRecordIds);
      },
    );
  });
});
