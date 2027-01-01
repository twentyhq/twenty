import { isDefined } from 'twenty-shared/utils';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { getUnknownObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-unknown-object-issues.util';
import {
  type WorkflowDatabaseEventTrigger,
  type WorkflowManualTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const getTriggerObject = (
  trigger: WorkflowDatabaseEventTrigger | WorkflowManualTrigger,
): { objectName: string; path: string; valueSuffix: string } | undefined => {
  if (trigger.type === WorkflowTriggerType.DATABASE_EVENT) {
    const [objectName, action] = trigger.settings.eventName.split('.');

    return {
      objectName,
      path: 'settings.eventName',
      valueSuffix: `.${action}`,
    };
  }

  const { availability } = trigger.settings;

  return isDefined(availability) && availability.type !== 'GLOBAL'
    ? {
        objectName: availability.objectNameSingular,
        path: 'settings.availability.objectNameSingular',
        valueSuffix: '',
      }
    : undefined;
};

export const getTriggerObjectIssues = ({
  trigger,
  objectIdByNameSingular,
}: {
  trigger: WorkflowDatabaseEventTrigger | WorkflowManualTrigger;
  objectIdByNameSingular: Record<string, string>;
}): WorkflowValidationIssue[] => {
  const triggerObject = getTriggerObject(trigger);

  if (!isDefined(triggerObject)) {
    return [];
  }

  return getUnknownObjectIssues({
    ...triggerObject,
    code: 'INVALID_SETTING_VALUE',
    targetedBy: 'The trigger',
    stepId: TRIGGER_STEP_ID,
    objectIdByNameSingular,
  });
};
