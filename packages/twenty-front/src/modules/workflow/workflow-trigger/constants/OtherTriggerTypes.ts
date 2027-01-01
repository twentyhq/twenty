import { type WorkflowTriggerType } from '@/workflow/types/Workflow';
import { doNotTranslate } from 'twenty-shared/i18n';
import { WORKFLOW_TRIGGER_DEFAULT_NAMES } from 'twenty-shared/workflow';

type OtherTriggerType = Exclude<WorkflowTriggerType, 'DATABASE_EVENT'>;

export const OTHER_TRIGGER_TYPES: {
  [TType in OtherTriggerType]: {
    defaultLabel: string;
    type: TType;
    icon: string;
  };
} = {
  MANUAL: {
    defaultLabel: doNotTranslate('Launch manually'),
    type: 'MANUAL',
    icon: 'IconHandMove',
  },
  CRON: {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.CRON,
    type: 'CRON',
    icon: 'IconClock',
  },
  WEBHOOK: {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.WEBHOOK,
    type: 'WEBHOOK',
    icon: 'IconWebhook',
  },
  APP_EVENT: {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.APP_EVENT,
    type: 'APP_EVENT',
    icon: 'IconApps',
  },
};
