import { createStore } from 'jotai';
import {
  RecordFilterGroupLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { getViewFiltersAndSortsFromRecordIndex } from '@/views/utils/getViewFiltersAndSortsFromRecordIndex';
import { ViewSortDirection } from '~/generated-metadata/graphql';

const instance = { instanceId: 'people' };

const buildRecordFilter = (
  id: string,
  overrides: Partial<RecordFilter> = {},
): RecordFilter => ({
  id,
  fieldMetadataId: 'city',
  type: 'TEXT',
  operand: ViewFilterOperand.CONTAINS,
  value: 'Paris',
  displayValue: 'Paris',
  label: 'City',
  ...overrides,
});

describe('getViewFiltersAndSortsFromRecordIndex', () => {
  it('should leave out the empty filters of the bar but keep the empty rules of an advanced filter', () => {
    const store = createStore();

    store.set(currentRecordFiltersComponentState.atomFamily(instance), [
      buildRecordFilter('filled'),
      buildRecordFilter('empty', { value: '' }),
      buildRecordFilter('empty-rule', {
        value: '',
        recordFilterGroupId: 'group',
      }),
    ]);

    const { viewFilters } = getViewFiltersAndSortsFromRecordIndex({
      store,
      recordIndexId: 'people',
      viewId: 'view',
    });

    expect(viewFilters.map(({ id }) => id)).toEqual(['filled', 'empty-rule']);
  });

  it('should read the groups, sorts and search of the open list', () => {
    const store = createStore();

    store.set(currentRecordFilterGroupsComponentState.atomFamily(instance), [
      { id: 'group', logicalOperator: RecordFilterGroupLogicalOperator.OR },
    ]);
    store.set(currentRecordSortsComponentState.atomFamily(instance), [
      {
        id: 'sort',
        fieldMetadataId: 'name',
        direction: ViewSortDirection.DESC,
      },
    ]);
    store.set(anyFieldFilterValueComponentState.atomFamily(instance), 'acme');

    expect(
      getViewFiltersAndSortsFromRecordIndex({
        store,
        recordIndexId: 'people',
        viewId: 'view',
      }),
    ).toMatchObject({
      viewFilterGroups: [{ id: 'group', viewId: 'view' }],
      viewSorts: [{ id: 'sort', direction: ViewSortDirection.DESC }],
      anyFieldFilterValue: 'acme',
    });
  });
});
