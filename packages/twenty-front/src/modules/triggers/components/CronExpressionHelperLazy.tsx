import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { Suspense, lazy } from 'react';

const CronExpressionHelperComponent = lazy(() =>
  import('./CronExpressionHelper').then((module) => ({
    default: module.CronExpressionHelper,
  })),
);

type CronExpressionHelperLazyProps = {
  triggerSchedule: TriggerSchedule;
  isVisible?: boolean;
  isScheduleVisible?: boolean;
  isUpcomingExecutionVisible?: boolean;
};

export const CronExpressionHelperLazy = ({
  triggerSchedule,
  isVisible = true,
  isScheduleVisible = true,
  isUpcomingExecutionVisible = true,
}: CronExpressionHelperLazyProps) => {
  if (!isVisible) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <CronExpressionHelperComponent
        triggerSchedule={triggerSchedule}
        isVisible={isVisible}
        isScheduleVisible={isScheduleVisible}
        isUpcomingExecutionVisible={isUpcomingExecutionVisible}
      />
    </Suspense>
  );
};
