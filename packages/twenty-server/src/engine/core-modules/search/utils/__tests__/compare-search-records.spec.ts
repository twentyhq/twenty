import {
  buildCompareSearchRecords,
  type SearchRecordPosition,
} from 'src/engine/core-modules/search/utils/compare-search-records';

const compareSearchRecords = buildCompareSearchRecords(
  new Map([
    ['person', { weight: 1, priorityRank: 5 }],
    ['company', { weight: 1, priorityRank: 4 }],
    ['opportunity', { weight: 1, priorityRank: 3 }],
    ['account', { weight: 1, priorityRank: 2 }],
    ['pet', { weight: 1, priorityRank: 2 }],
    ['note', { weight: 0.7, priorityRank: 2 }],
    ['task', { weight: 0.7, priorityRank: 1 }],
  ]),
);

const buildRecord = (
  objectNameSingular: string,
  recordId: string,
  score: number,
): SearchRecordPosition => ({ objectNameSingular, recordId, score });

const sortRecordIds = (records: SearchRecordPosition[]) =>
  [...records].sort(compareSearchRecords).map(({ recordId }) => recordId);

describe('compareSearchRecords', () => {
  it('ranks records by score across objects', () => {
    const records = [
      buildRecord('task', 'task-body-match', 0.04),
      buildRecord('person', 'person-john-smith', 0.53),
      buildRecord('company', 'company-john-deere', 1.06),
      buildRecord('note', 'note-titled-john-deere', 0.74),
    ];

    expect(sortRecordIds(records)).toEqual([
      'company-john-deere',
      'note-titled-john-deere',
      'person-john-smith',
      'task-body-match',
    ]);
  });

  it('breaks score ties by object priority', () => {
    const records = [
      buildRecord('workspaceMember', 'workspaceMember', 1),
      buildRecord('task', 'task', 1),
      buildRecord('note', 'note', 1),
      buildRecord('opportunity', 'opportunity', 1),
      buildRecord('account', 'account', 1),
      buildRecord('person', 'person', 1),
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

  it('breaks priority ties by object name, then record id', () => {
    const records = [
      buildRecord('pet', 'b', 1),
      buildRecord('pet', 'a', 1),
      buildRecord('account', 'c', 1),
    ];

    expect(sortRecordIds(records)).toEqual(['c', 'a', 'b']);
  });
});
