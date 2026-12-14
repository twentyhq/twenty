import { type StepFilter, type StepFilterGroup } from '@/types/StepFilters';
import { isDefined } from '@/utils/validation/isDefined';
import { MAX_STEP_FILTER_GROUPS } from '@/workflow/constants/MaxStepFilterGroups';
import { MAX_STEP_FILTERS } from '@/workflow/constants/MaxStepFilters';

export type StepFilterStructureIssue = {
  path: (string | number)[];
  message: string;
};

export const getStepFilterStructureIssues = ({
  stepFilterGroups,
  stepFilters,
}: {
  stepFilterGroups: Pick<StepFilterGroup, 'id' | 'parentStepFilterGroupId'>[];
  stepFilters: Pick<StepFilter, 'stepFilterGroupId'>[];
}): StepFilterStructureIssue[] => {
  const sizeIssues: StepFilterStructureIssue[] = [
    ...(stepFilterGroups.length > MAX_STEP_FILTER_GROUPS
      ? [
          {
            path: ['stepFilterGroups'],
            message: `A filter can have at most ${MAX_STEP_FILTER_GROUPS} filter groups`,
          },
        ]
      : []),
    ...(stepFilters.length > MAX_STEP_FILTERS
      ? [
          {
            path: ['stepFilters'],
            message: `A filter can have at most ${MAX_STEP_FILTERS} conditions`,
          },
        ]
      : []),
  ];

  if (sizeIssues.length > 0) {
    return sizeIssues;
  }

  const issues: StepFilterStructureIssue[] = [];
  const parentIdByStepFilterGroupId = new Map<string, string | undefined>();

  stepFilterGroups.forEach((stepFilterGroup, index) => {
    if (parentIdByStepFilterGroupId.has(stepFilterGroup.id)) {
      issues.push({
        path: ['stepFilterGroups', index, 'id'],
        message: `Filter group ${stepFilterGroup.id} is declared more than once`,
      });
    }

    parentIdByStepFilterGroupId.set(
      stepFilterGroup.id,
      stepFilterGroup.parentStepFilterGroupId,
    );
  });

  stepFilterGroups.forEach((stepFilterGroup, index) => {
    const parentId = stepFilterGroup.parentStepFilterGroupId;
    const path = ['stepFilterGroups', index, 'parentStepFilterGroupId'];

    if (!isDefined(parentId)) {
      return;
    }

    if (!parentIdByStepFilterGroupId.has(parentId)) {
      issues.push({
        path,
        message: `Filter group ${parentId} is not declared in stepFilterGroups`,
      });

      return;
    }

    const visitedIds = new Set([stepFilterGroup.id]);

    for (
      let ancestorId: string | undefined = parentId;
      isDefined(ancestorId);
      ancestorId = parentIdByStepFilterGroupId.get(ancestorId)
    ) {
      if (visitedIds.has(ancestorId)) {
        issues.push({
          path,
          message: `Filter group ${stepFilterGroup.id} is not reachable from a root group`,
        });

        return;
      }

      visitedIds.add(ancestorId);
    }
  });

  stepFilters.forEach((stepFilter, index) => {
    if (!parentIdByStepFilterGroupId.has(stepFilter.stepFilterGroupId)) {
      issues.push({
        path: ['stepFilters', index, 'stepFilterGroupId'],
        message: `Filter group ${stepFilter.stepFilterGroupId} is not declared in stepFilterGroups`,
      });
    }
  });

  return issues;
};
