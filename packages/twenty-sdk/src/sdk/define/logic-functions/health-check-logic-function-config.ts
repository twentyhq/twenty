import type {
  HealthCheckHandler,
  UserHealthCheckHandler,
} from '@/sdk/define/logic-functions/health-check-handler-type';
import type { LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';

type HealthCheckLogicFunctionConfigBase = Omit<
  LogicFunctionConfig,
  | 'triggers'
  | 'cronTriggerSettings'
  | 'databaseEventTriggerSettings'
  | 'eventTriggerSettings'
  | 'httpRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
  | 'requiredPermissionFlagUniversalIdentifiers'
  | 'serverRouteTriggerSettings'
  | 'handler'
>;

export type WorkspaceHealthCheckLogicFunctionConfig =
  HealthCheckLogicFunctionConfigBase & {
    runOnUserPreferences?: false;
    handler: HealthCheckHandler;
  };

export type UserHealthCheckLogicFunctionConfig =
  HealthCheckLogicFunctionConfigBase & {
    runOnUserPreferences: true;
    handler: UserHealthCheckHandler;
  };

export type HealthCheckLogicFunctionConfig =
  | WorkspaceHealthCheckLogicFunctionConfig
  | UserHealthCheckLogicFunctionConfig;
