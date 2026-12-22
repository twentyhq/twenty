import { ViewFilterOperand } from 'twenty-shared/types';

import { type ViewFilter } from '@/views/types/ViewFilter';
import { type ViewFilterGroup } from '@/views/types/ViewFilterGroup';
import { ViewFilterGroupLogicalOperator } from '@/views/types/ViewFilterGroupLogicalOperator';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { type ViewSort } from '@/views/types/ViewSort';
import { areViewFiltersAndSortsDifferent } from '@/views/utils/areViewFiltersAndSortsDifferent';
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
});

describe('areViewFiltersAndSortsDifferent', () => {
  it('should ignore an empty search and dates set by the server', () => {
    expect(
      areViewFiltersAndSortsDifferent(
        {
          ...savedFiltersAndSorts,
          viewSorts: [{ ...viewSort, createdAt: '2026-12-22' }],
        },
        { ...savedFiltersAndSorts, anyFieldFilterValue: '' },
      ),
    ).toBe(false);
  });

  it.each<[string, Partial<ViewFiltersAndSorts>]>([
    ['a removed filter', { viewFilters: [buildViewFilter('city')] }],
    ['a removed sort', { viewSorts: [] }],
    [
      'a flipped sort',
      { viewSorts: [{ ...viewSort, direction: ViewSortDirection.DESC }] },
    ],
    ['a search', { anyFieldFilterValue: 'acme' }],
  ])('should notice %s', (_, changes) => {
    expect(
      areViewFiltersAndSortsDifferent(savedFiltersAndSorts, {
        ...savedFiltersAndSorts,
        ...changes,
      }),
    ).toBe(true);
  });
});
