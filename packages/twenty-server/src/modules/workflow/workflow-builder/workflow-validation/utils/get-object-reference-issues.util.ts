import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { getClosestCandidates } from 'twenty-shared/workflow';

import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';

export const getObjectReferenceIssues: WorkflowSettingRule = ({
  step,
  path,
  value,
  objectIdByNameSingular,
}) => {
  if (!isString(value) || isDefined(objectIdByNameSingular[value])) {
    return [];
  }

  return [
    {
      severity: 'error',
      code: 'OBJECT_NOT_FOUND',
      message: `Step "${step.name ?? step.id}" targets object "${value}" which does not exist in this workspace.`,
      stepId: step.id,
      path,
      hint: `Set ${path} to the singular name of an object of this workspace, such as "company".`,
      suggestions: getClosestCandidates(
        value,
        Object.keys(objectIdByNameSingular),
      ),
    },
  ];
};
