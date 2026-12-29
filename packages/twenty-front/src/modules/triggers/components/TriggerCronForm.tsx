import { useState } from 'react';

import { TriggerCronSpreadField } from '@/triggers/components/TriggerCronSpreadField';
import { TriggerScheduleFields } from '@/triggers/components/TriggerScheduleFields';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { type TriggerCronSettings } from '@/triggers/types/TriggerSettings';
import { convertCronExpressionToSchedule } from '@/triggers/utils/convertCronExpressionToSchedule';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';

type TriggerCronFormProps = {
  settings: TriggerCronSettings;
  onSettingsChange: (nextSettings: TriggerCronSettings) => void;
  isReadOnly: boolean;
};

export const TriggerCronForm = ({
  settings,
  onSettingsChange,
  isReadOnly,
}: TriggerCronFormProps) => {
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
    <>
      <TriggerScheduleFields
        triggerSchedule={triggerSchedule}
        onTriggerScheduleChange={handleTriggerScheduleChange}
        isReadOnly={isReadOnly}
      />
      <TriggerCronSpreadField
        spreadMs={settings.spreadMs}
        onSpreadMsChange={(spreadMs) =>
          onSettingsChange({ ...settings, spreadMs })
        }
        isReadOnly={isReadOnly}
      />
    </>
  );
};
