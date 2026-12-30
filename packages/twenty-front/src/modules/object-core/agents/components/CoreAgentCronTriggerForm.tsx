import { useState } from 'react';

import { TriggerScheduleFields } from '@/triggers/components/TriggerScheduleFields';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { type TriggerCronSettings } from '@/triggers/types/TriggerSettings';
import { convertCronExpressionToSchedule } from '@/triggers/utils/convertCronExpressionToSchedule';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';

type CoreAgentCronTriggerFormProps = {
  settings: TriggerCronSettings;
  onSettingsChange: (nextSettings: TriggerCronSettings) => void;
  isReadOnly: boolean;
};

export const CoreAgentCronTriggerForm = ({
  settings,
  onSettingsChange,
  isReadOnly,
}: CoreAgentCronTriggerFormProps) => {
  // Kept apart from the pattern, which cannot tell a custom schedule from a simple one
  const [triggerSchedule, setTriggerSchedule] = useState(() =>
    convertCronExpressionToSchedule(settings.pattern),
  );

  const handleTriggerScheduleChange = (nextSchedule: TriggerSchedule) => {
    setTriggerSchedule(nextSchedule);
    onSettingsChange({
      ...settings,
      pattern: convertScheduleToCronExpression(nextSchedule),
    });
  };

  return (
    <TriggerScheduleFields
      triggerSchedule={triggerSchedule}
      onTriggerScheduleChange={handleTriggerScheduleChange}
      isReadOnly={isReadOnly}
    />
  );
};
