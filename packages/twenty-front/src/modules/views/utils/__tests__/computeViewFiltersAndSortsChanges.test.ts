import { ViewFilterOperand } from 'twenty-shared/types';

import { type ViewFilter } from '@/views/types/ViewFilter';
import { type ViewFilterGroup } from '@/views/types/ViewFilterGroup';
import { ViewFilterGroupLogicalOperator } from '@/views/types/ViewFilterGroupLogicalOperator';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { type ViewSort } from '@/views/types/ViewSort';
import { computeViewFiltersAndSortsChanges } from '@/views/utils/computeViewFiltersAndSortsChanges';
import { ViewSortDirection } from '~/generated-metadata/graphql';

const buildViewFilter = (
  id: string,
  overrides: Partial<ViewFilter> = {},
): ViewFilter => ({
  id,
  fieldMetadataId: `field-of-${id}`,
  operand: ViewFilterOperand.CONTAINS,
  value: 'Paris',
  viewFilterGroupId: null,
  positionInViewFilterGroup: null,
  subFieldName: null,
  relationTargetFieldMetadataId: null,
  ...overrides,
});

const viewFilterGroup: ViewFilterGroup = {
  id: 'group',
  viewId: 'view',
  logicalOperator: ViewFilterGroupLogicalOperator.OR,
};

const viewSort: ViewSort = {
  id: 'sort',
  fieldMetadataId: 'name',
  direction: ViewSortDirection.ASC,
  subFieldName: null,
  relationTargetFieldMetadataId: null,
};

const savedFiltersAndSorts: ViewFiltersAndSorts = {
  viewFilters: [
    buildViewFilter('city'),
    buildViewFilter('grouped', { viewFilterGroupId: 'group' }),
  ],
  viewFilterGroups: [viewFilterGroup],
  viewSorts: [viewSort],
  anyFieldFilterValue: null,
};

describe('computeViewFiltersAndSortsChanges', () => {
  it('should list created, updated and deleted filters', () => {
    const changes = computeViewFiltersAndSortsChanges({
      savedFiltersAndSorts: {
        ...savedFiltersAndSorts,
        viewFilters: [buildViewFilter('city'), buildViewFilter('name')],
      },
      filtersAndSorts: {
        ...savedFiltersAndSorts,
        viewFilters: [
          buildViewFilter('city', { value: 'Lyon' }),
          buildViewFilter('employees'),
        ],
      },
    });

    expect(changes.viewFiltersToCreate.map(({ id }) => id)).toEqual([
      'employees',
    ]);
    expect(changes.viewFiltersToUpdate.map(({ id }) => id)).toEqual(['city']);
    expect(changes.viewFiltersToDelete.map(({ id }) => id)).toEqual(['name']);
  });

  it('should list created and updated groups', () => {
    const changes = computeViewFiltersAndSortsChanges({
      savedFiltersAndSorts,
      filtersAndSorts: {
        ...savedFiltersAndSorts,
        viewFilterGroups: [
          {
            ...viewFilterGroup,
            logicalOperator: ViewFilterGroupLogicalOperator.AND,
          },
          { ...viewFilterGroup, id: 'added' },
        ],
      },
    });

    expect(changes.viewFilterGroupsToCreate.map(({ id }) => id)).toEqual([
      'added',
    ]);
    expect(changes.viewFilterGroupsToUpdate).toEqual([
      {
        ...viewFilterGroup,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
      },
    ]);
    expect(changes.viewFilterGroupIdsToDelete).toEqual([]);
  });

  it('should leave the filters of a deleted group to the server', () => {
    const changes = computeViewFiltersAndSortsChanges({
      savedFiltersAndSorts,
      filtersAndSorts: {
        ...savedFiltersAndSorts,
        viewFilters: [],
        viewFilterGroups: [],
      },
    });

    expect(changes.viewFilterGroupIdsToDelete).toEqual(['group']);
    expect(changes.viewFiltersToDelete.map(({ id }) => id)).toEqual(['city']);
  });

  it('should list created, updated and deleted sorts', () => {
    const changes = computeViewFiltersAndSortsChanges({
      savedFiltersAndSorts: {
        ...savedFiltersAndSorts,
        viewSorts: [
          viewSort,
          { ...viewSort, id: 'removed', fieldMetadataId: 'employees' },
        ],
      },
      filtersAndSorts: {
        ...savedFiltersAndSorts,
        viewSorts: [
          { ...viewSort, direction: ViewSortDirection.DESC },
          { ...viewSort, id: 'added', fieldMetadataId: 'city' },
        ],
      },
    });

    expect(changes.viewSortsToCreate.map(({ id }) => id)).toEqual(['added']);
    expect(changes.viewSortsToUpdate.map(({ id }) => id)).toEqual(['sort']);
    expect(changes.viewSortsToDelete.map(({ id }) => id)).toEqual(['removed']);
  });

  it.each([
    ['', false],
    ['acme', true],
  ])(
    'should compare the search "%s" with a view saved without one',
    (anyFieldFilterValue, isAnyFieldFilterValueChanged) => {
      expect(
        computeViewFiltersAndSortsChanges({
          savedFiltersAndSorts,
          filtersAndSorts: { ...savedFiltersAndSorts, anyFieldFilterValue },
        }).isAnyFieldFilterValueChanged,
      ).toBe(isAnyFieldFilterValueChanged);
    },
  );
});
