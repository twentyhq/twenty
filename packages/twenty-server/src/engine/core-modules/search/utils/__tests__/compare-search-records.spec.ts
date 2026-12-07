import {
  compareSearchRecords,
  type SearchRecordPosition,
} from 'src/engine/core-modules/search/utils/compare-search-records';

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

  it('breaks score ties by object name, then record id', () => {
    const records = [
      buildRecord('person', 'b', 1),
      buildRecord('person', 'a', 1),
      buildRecord('company', 'c', 1),
    ];

    expect(sortRecordIds(records)).toEqual(['c', 'a', 'b']);
  });
});
