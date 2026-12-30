import { type AgentTrigger } from 'twenty-shared/application';
import { v4 } from 'uuid';

import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';
import { getDefaultTriggerSchedule } from '@/triggers/utils/getDefaultTriggerSchedule';

export const buildDefaultCoreAgentTrigger = (
  trigger: { type: 'CRON' } | { type: 'DATABASE_EVENT'; eventName: string },
): AgentTrigger => {
  if (trigger.type === 'CRON') {
    return {
      id: v4(),
      type: 'CRON',
      isActive: true,
      instructions: null,
      settings: {
        pattern: convertScheduleToCronExpression(
          getDefaultTriggerSchedule('DAYS'),
        ),
      },
    };
  }

  return {
    id: v4(),
    type: 'DATABASE_EVENT',
    isActive: true,
    instructions: null,
    settings: { eventName: trigger.eventName },
  };
};
