import { isDefined } from 'twenty-shared/utils';
import {
  getClosestCandidates,
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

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

  if (
    !isDefined(triggerObject) ||
    isDefined(objectIdByNameSingular[triggerObject.objectName])
  ) {
    return [];
  }

  const { objectName, path, valueSuffix } = triggerObject;

  return [
    {
      severity: 'error',
      code: 'INVALID_SETTING_VALUE',
      message: `The trigger targets object "${objectName}" which does not exist in this workspace.`,
      stepId: TRIGGER_STEP_ID,
      path,
      hint: `Set ${path} to use the singular name of an object of this workspace, such as "company${valueSuffix}".`,
      suggestions: getClosestCandidates(
        objectName,
        Object.keys(objectIdByNameSingular),
      ).map((candidate) => `${candidate}${valueSuffix}`),
    },
  ];
};
