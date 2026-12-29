import { type Locale } from 'date-fns';

import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { describeCronExpression } from '~/utils/cron-to-human/describeCronExpression';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';
import { t } from '@lingui/core/macro';

export const getTriggerScheduleDescription = (
  triggerSchedule: TriggerSchedule,
  localeCatalog?: Locale,
): string | null => {
  const cronExpression = convertScheduleToCronExpression(triggerSchedule);

  if (!cronExpression) {
    return null;
  }

  try {
    return describeCronExpression(
      cronExpression,
      { use24HourTimeFormat: true },
      localeCatalog,
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : t`Invalid cron expression`;
    return errorMessage;
  }
};
