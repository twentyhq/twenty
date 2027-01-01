import { isString } from '@sniptt/guards';

import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';
import { getUnknownObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-unknown-object-issues.util';

export const getObjectReferenceIssues: WorkflowSettingRule = ({
  step,
  path,
  value,
  objectIdByNameSingular,
}) => {
  if (!isString(value)) {
    return [];
  }

  return getUnknownObjectIssues({
    code: 'OBJECT_NOT_FOUND',
    objectName: value,
    targetedBy: `Step "${step.name ?? step.id}"`,
    stepId: step.id,
    path,
    objectIdByNameSingular,
  });
};
