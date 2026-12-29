import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';

const TRIGGER_LABELS = [
  { settingsKey: 'httpRouteTriggerSettings', label: msg`HTTP` },
  { settingsKey: 'serverRouteTriggerSettings', label: msg`Server route` },
  { settingsKey: 'cronTriggerSettings', label: msg`Cron` },
  { settingsKey: 'databaseEventTriggerSettings', label: msg`Database event` },
  { settingsKey: 'toolTriggerSettings', label: msg`AI tool` },
  { settingsKey: 'workflowActionTriggerSettings', label: msg`Workflow action` },
] as const;

type TriggerSettingsKey = (typeof TRIGGER_LABELS)[number]['settingsKey'];

export const getCoreLogicFunctionTriggerLabels = (
  logicFunction: Pick<CoreLogicFunctionTableRow, TriggerSettingsKey>,
): MessageDescriptor[] =>
  TRIGGER_LABELS.filter(({ settingsKey }) =>
    isDefined(logicFunction[settingsKey]),
  ).map(({ label }) => label);
