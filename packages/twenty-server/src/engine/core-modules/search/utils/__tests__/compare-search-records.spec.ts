import {
  buildCompareSearchRecords,
  type SearchRecordPosition,
} from 'src/engine/core-modules/search/utils/compare-search-records';

const compareSearchRecords = buildCompareSearchRecords(
  new Map([
    ['person', { groupRank: 1, priorityRank: 5 }],
    ['company', { groupRank: 1, priorityRank: 4 }],
    ['opportunity', { groupRank: 1, priorityRank: 3 }],
    ['account', { groupRank: 1, priorityRank: 2 }],
    ['pet', { groupRank: 1, priorityRank: 2 }],
    ['note', { groupRank: 0, priorityRank: 2 }],
    ['task', { groupRank: 0, priorityRank: 1 }],
    ['workspaceMember', { groupRank: 0, priorityRank: 0 }],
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

  it('ranks a company matching every term ahead of people matching one', () => {
    const records = [
      buildRecord('person', 'person-john-a', 0, 0.03),
      buildRecord('person', 'person-john-b', 0, 0.03),
      buildRecord('company', 'company-john-deere', 0.1),
    ];

    expect(sortRecordIds(records)).toEqual([
      'company-john-deere',
      'person-john-a',
      'person-john-b',
    ]);
  });

  it('ranks groups before relevance, and relevance inside a group', () => {
    const records = [
      buildRecord('workspaceMember', 'workspaceMember', 0.9),
      buildRecord('task', 'task', 0.8),
      buildRecord('note', 'note', 0.7),
      buildRecord('opportunity', 'opportunity', 0.1),
      buildRecord('account', 'account', 0.2),
      buildRecord('person', 'person', 0.3),
    ];

    expect(sortRecordIds(records)).toEqual([
      'person',
      'account',
      'opportunity',
      'workspaceMember',
      'task',
      'note',
    ]);
  });

  it('breaks relevance ties by object priority', () => {
    const records = [
      buildRecord('workspaceMember', 'workspaceMember', 0.1),
      buildRecord('task', 'task', 0.1),
      buildRecord('note', 'note', 0.1),
      buildRecord('opportunity', 'opportunity', 0.1),
      buildRecord('account', 'account', 0.1),
      buildRecord('person', 'person', 0.1),
    ];

    expect(sortRecordIds(records)).toEqual([
      'person',
      'opportunity',
      'account',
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

  it('breaks exact ties by object name, keeping query order within an object', () => {
    const records = [
      buildRecord('pet', 'b', 0.1),
      buildRecord('pet', 'a', 0.1),
      buildRecord('account', 'c', 0.1),
    ];

    expect(sortRecordIds(records)).toEqual(['c', 'b', 'a']);
  });
});
