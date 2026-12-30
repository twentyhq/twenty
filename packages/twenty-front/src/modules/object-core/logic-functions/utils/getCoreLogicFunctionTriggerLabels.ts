import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';
import { TriggerType } from '~/generated-metadata/graphql';

type CoreLogicFunctionTriggers = Pick<
  CoreLogicFunctionTableRow,
  | 'triggerTypes'
  | 'serverRouteTriggerSettings'
  | 'toolTriggerSettings'
  | 'workflowActionTriggerSettings'
>;

export const getCoreLogicFunctionTriggerLabels = ({
  triggerTypes,
  serverRouteTriggerSettings,
  toolTriggerSettings,
  workflowActionTriggerSettings,
}: CoreLogicFunctionTriggers): MessageDescriptor[] =>
  [
    {
      isTriggeredBy: triggerTypes.includes(TriggerType.ROUTE),
      label: msg`HTTP`,
    },
    {
      isTriggeredBy: isDefined(serverRouteTriggerSettings),
      label: msg`Server route`,
    },
    {
      isTriggeredBy: triggerTypes.includes(TriggerType.CRON),
      label: msg`Cron`,
    },
    {
      isTriggeredBy: triggerTypes.includes(TriggerType.DATABASE_EVENT),
      label: msg`Database event`,
    },
    {
      isTriggeredBy: triggerTypes.includes(TriggerType.APP_EVENT),
      label: msg`App event`,
    },
    { isTriggeredBy: isDefined(toolTriggerSettings), label: msg`AI tool` },
    {
      isTriggeredBy: isDefined(workflowActionTriggerSettings),
      label: msg`Workflow action`,
    },
  ]
    .filter(({ isTriggeredBy }) => isTriggeredBy)
    .map(({ label }) => label);
