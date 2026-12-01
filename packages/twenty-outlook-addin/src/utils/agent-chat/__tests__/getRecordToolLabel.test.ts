import { describe, expect, it } from 'vitest';

import { getRecordToolLabel } from '../getRecordToolLabel';

describe('getRecordToolLabel', () => {
  it.each([
    ['find_records', 'Searched company records', 'Searching company records'],
    ['group_records', 'Grouped company records', 'Grouping company records'],
    ['create_records', 'Created company records', 'Creating company records'],
    ['upsert_records', 'Saved company records', 'Saving company records'],
    ['update_record', 'Updated company records', 'Updating company records'],
    ['update_records', 'Updated company records', 'Updating company records'],
    ['delete_records', 'Deleted company records', 'Deleting company records'],
    ['merge_records', 'Merged company records', 'Merging company records'],
  ])('labels %s by its object', (toolName, finished, unfinished) => {
    const input = { objectName: 'company' };

    expect(getRecordToolLabel({ toolName, input, isFinished: true })).toBe(
      finished,
    );
    expect(getRecordToolLabel({ toolName, input, isFinished: false })).toBe(
      unfinished,
    );
  });

  it.each([
    ['find_many_companies', 'Searched companies', 'Searching companies'],
    ['find_one_person', 'Searched person', 'Searching person'],
    [
      'group_by_opportunities',
      'Grouped opportunities',
      'Grouping opportunities',
    ],
    ['create_one_task', 'Created task', 'Creating task'],
    ['create_many_notes', 'Created notes', 'Creating notes'],
    ['update_one_company', 'Updated company', 'Updating company'],
    ['update_many_people', 'Updated people', 'Updating people'],
    ['upsert_many_people', 'Saved people', 'Saving people'],
    ['delete_one_note', 'Deleted note', 'Deleting note'],
    ['delete_many_tasks', 'Deleted tasks', 'Deleting tasks'],
    ['merge_many_people', 'Merged people', 'Merging people'],
  ])('labels %s from its name', (toolName, finished, unfinished) => {
    expect(getRecordToolLabel({ toolName, input: {}, isFinished: true })).toBe(
      finished,
    );
    expect(getRecordToolLabel({ toolName, input: {}, isFinished: false })).toBe(
      unfinished,
    );
  });

  it('falls back to records without an object name', () => {
    expect(
      getRecordToolLabel({
        toolName: 'find_records',
        input: {},
        isFinished: true,
      }),
    ).toBe('Searched records');
  });

  it('leaves other tools to the caller', () => {
    expect(
      getRecordToolLabel({
        toolName: 'web_search',
        input: {},
        isFinished: true,
      }),
    ).toBeNull();
  });
});
