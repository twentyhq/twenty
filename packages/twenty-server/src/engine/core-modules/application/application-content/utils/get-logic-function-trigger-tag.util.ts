import {
  type LogicFunctionManifest,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

type LogicFunctionExposureSettingsKey =
  | 'serverRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings';

// Installed logic functions store missing settings as null, manifests omit them
type LogicFunctionExposureSettings = {
  [Key in LogicFunctionExposureSettingsKey]?: LogicFunctionManifest[Key] | null;
};

export const getLogicFunctionTriggerTag = ({
  logicFunction,
  triggerTypes,
}: {
  logicFunction: LogicFunctionExposureSettings;
  triggerTypes: TriggerType[];
}): string | null => {
  if (triggerTypes.includes('APP_EVENT')) {
    return 'APP_EVENT';
  }

  if (triggerTypes.includes('DATABASE_EVENT')) {
    return 'DATABASE_EVENT';
  }

  if (triggerTypes.includes('ROUTE')) {
    return 'HTTP_ROUTE';
  }

  if (isDefined(logicFunction.serverRouteTriggerSettings)) {
    return 'SERVER_ROUTE';
  }

  if (triggerTypes.includes('CRON')) {
    return 'CRON';
  }

  if (isDefined(logicFunction.toolTriggerSettings)) {
    return 'TOOL';
  }

  if (isDefined(logicFunction.workflowActionTriggerSettings)) {
    return 'WORKFLOW_ACTION';
  }

  return null;
};
