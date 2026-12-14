import { MAX_STEP_FILTER_GROUPS } from '@/workflow/constants/MaxStepFilterGroups';
import { MAX_STEP_FILTERS } from '@/workflow/constants/MaxStepFilters';
import { getStepFilterStructureIssues } from '@/workflow/utils/getStepFilterStructureIssues';

describe('getStepFilterStructureIssues', () => {
  it('accepts nested groups whose filters point to declared groups', () => {
    expect(
      getStepFilterStructureIssues({
        stepFilterGroups: [
          { id: 'root' },
          { id: 'child', parentStepFilterGroupId: 'root' },
          { id: 'grandchild', parentStepFilterGroupId: 'child' },
        ],
        stepFilters: [
          { stepFilterGroupId: 'root' },
          { stepFilterGroupId: 'grandchild' },
        ],
      }),
    ).toEqual([]);
  });

  it('refuses a group id declared twice', () => {
    expect(
      getStepFilterStructureIssues({
        stepFilterGroups: [
          { id: 'root' },
          { id: 'child', parentStepFilterGroupId: 'root' },
          { id: 'child', parentStepFilterGroupId: 'root' },
        ],
        stepFilters: [],
      }),
    ).toEqual([
      {
        path: ['stepFilterGroups', 2, 'id'],
        message: 'Filter group child is declared more than once',
      },
    ]);
  });

  it('refuses groups and filters pointing to an undeclared group', () => {
    expect(
      getStepFilterStructureIssues({
        stepFilterGroups: [
          { id: 'root' },
          { id: 'orphan', parentStepFilterGroupId: 'missing-parent' },
        ],
        stepFilters: [{ stepFilterGroupId: 'missing-group' }],
      }),
    ).toEqual([
      {
        path: ['stepFilterGroups', 1, 'parentStepFilterGroupId'],
        message:
          'Filter group missing-parent is not declared in stepFilterGroups',
      },
      {
        path: ['stepFilters', 0, 'stepFilterGroupId'],
        message:
          'Filter group missing-group is not declared in stepFilterGroups',
      },
    ]);
  });

  it('refuses groups nested in each other', () => {
    expect(
      getStepFilterStructureIssues({
        stepFilterGroups: [
          { id: 'root' },
          { id: 'first', parentStepFilterGroupId: 'second' },
          { id: 'second', parentStepFilterGroupId: 'first' },
        ],
        stepFilters: [],
      }).map(({ message }) => message),
    ).toEqual([
      'Filter group first is not reachable from a root group',
      'Filter group second is not reachable from a root group',
    ]);
  });

  it('refuses more groups or filters than the limits', () => {
    expect(
      getStepFilterStructureIssues({
        stepFilterGroups: Array.from(
          { length: MAX_STEP_FILTER_GROUPS + 1 },
          (_, index) => ({ id: `group-${index}` }),
        ),
        stepFilters: Array.from({ length: MAX_STEP_FILTERS + 1 }, () => ({
          stepFilterGroupId: 'group-0',
        })),
      }).map(({ path }) => path),
    ).toEqual([['stepFilterGroups'], ['stepFilters']]);
  });

  it('accepts groups and filters up to the limits', () => {
    expect(
      getStepFilterStructureIssues({
        stepFilterGroups: Array.from(
          { length: MAX_STEP_FILTER_GROUPS },
          (_, index) => ({ id: `group-${index}` }),
        ),
        stepFilters: Array.from({ length: MAX_STEP_FILTERS }, () => ({
          stepFilterGroupId: 'group-0',
        })),
      }),
    ).toEqual([]);
  });
});
