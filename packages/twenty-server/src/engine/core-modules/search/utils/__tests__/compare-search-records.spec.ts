import {
  buildCompareSearchRecords,
  type SearchRecordPosition,
} from 'src/engine/core-modules/search/utils/compare-search-records';

const compareSearchRecords = buildCompareSearchRecords(
  new Map([
    ['person', 5],
    ['company', 4],
    ['account', 4],
    ['opportunity', 3],
    ['note', 2],
    ['task', 1],
    ['workspaceMember', 0],
  ]),
);

const buildRecord = (
  objectNameSingular: string,
  recordId: string,
  tsRankCD: number,
  tsRank = tsRankCD,
): SearchRecordPosition => ({ objectNameSingular, recordId, tsRankCD, tsRank });

const sortRecordIds = (records: SearchRecordPosition[]) =>
  [...records].sort(compareSearchRecords).map(({ recordId }) => recordId);

describe('compareSearchRecords', () => {
  it('ranks a custom object ahead of tasks with higher text relevance', () => {
    const records = [
      buildRecord('task', 'task-highly-relevant', 0.9),
      buildRecord('account', 'account-barely-relevant', 0.1),
    ];

    expect(sortRecordIds(records)).toEqual([
      'account-barely-relevant',
      'task-highly-relevant',
    ]);
  });

  it('ranks a person ahead of notes repeating their name', () => {
    const records = [
      buildRecord('note', 'note-diane-diane-diane', 0.6),
      buildRecord('note', 'note-diane-diane', 0.4),
      buildRecord('person', 'person-diane', 0.1),
    ];

    expect(sortRecordIds(records)).toEqual([
      'person-diane',
      'note-diane-diane-diane',
      'note-diane-diane',
    ]);
  });

  it('ranks objects by priority before relevance', () => {
    const records = [
      buildRecord('workspaceMember', 'workspaceMember', 0.9),
      buildRecord('task', 'task', 0.5),
      buildRecord('note', 'note', 0.5),
      buildRecord('opportunity', 'opportunity', 0.5),
      buildRecord('account', 'account', 0.5),
      buildRecord('person', 'person', 0.5),
    ];

    expect(sortRecordIds(records)).toEqual([
      'person',
      'account',
      'opportunity',
      'note',
      'task',
      'workspaceMember',
    ]);
  });

  it('interleaves company and custom records by text relevance', () => {
    const records = [
      buildRecord('company', 'company-low', 0.1),
      buildRecord('account', 'account-high', 0.5),
      buildRecord('company', 'company-high', 0.4),
      buildRecord('account', 'account-low', 0.2),
      buildRecord('company', 'company-same-cd-lower-rank', 0.4, 0.1),
    ];

    expect(sortRecordIds(records)).toEqual([
      'account-high',
      'company-high',
      'company-same-cd-lower-rank',
      'account-low',
      'company-low',
    ]);
  });

  it('breaks exact ties by object name, then record id', () => {
    const records = [
      buildRecord('company', 'b', 0.1),
      buildRecord('company', 'a', 0.1),
      buildRecord('account', 'c', 0.1),
    ];

    expect(sortRecordIds(records)).toEqual(['c', 'a', 'b']);
  });
});
