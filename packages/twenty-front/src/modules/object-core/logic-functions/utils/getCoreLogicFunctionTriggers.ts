import { isDefined } from 'twenty-shared/utils';

import { type CoreLogicFunctionTrigger } from '@/object-core/logic-functions/types/CoreLogicFunctionTrigger';
import { type CoreLogicFunctionTriggerFields } from '@/object-core/logic-functions/types/CoreLogicFunctionTriggerFields';
import { TriggerType } from '~/generated-metadata/graphql';

export const getCoreLogicFunctionTriggers = ({
  triggerTypes,
  serverRouteTriggerSettings,
  toolTriggerSettings,
  workflowActionTriggerSettings,
}: CoreLogicFunctionTriggerFields): CoreLogicFunctionTrigger[] => [
  ...(triggerTypes.includes(TriggerType.ROUTE) ? ['HTTP' as const] : []),
  ...(isDefined(serverRouteTriggerSettings) ? ['SERVER_ROUTE' as const] : []),
  ...(triggerTypes.includes(TriggerType.CRON) ? ['CRON' as const] : []),
  ...(triggerTypes.includes(TriggerType.DATABASE_EVENT)
    ? ['DATABASE_EVENT' as const]
    : []),
  ...(triggerTypes.includes(TriggerType.APP_EVENT)
    ? ['APP_EVENT' as const]
    : []),
  ...(isDefined(toolTriggerSettings) ? ['AI_TOOL' as const] : []),
  ...(isDefined(workflowActionTriggerSettings)
    ? ['WORKFLOW_ACTION' as const]
    : []),
];
