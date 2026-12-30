import { useState } from 'react';

import { TriggerCronSpreadField } from '@/triggers/components/TriggerCronSpreadField';
import { TriggerScheduleFields } from '@/triggers/components/TriggerScheduleFields';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { type TriggerCronSettings } from '@/triggers/types/TriggerSettings';
import { convertCronExpressionToSchedule } from '@/triggers/utils/convertCronExpressionToSchedule';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';

type TriggerCronFormProps = {
  settings: TriggerCronSettings;
  onSettingsChange: (update: Partial<TriggerCronSettings>) => void;
  isReadOnly: boolean;
};

export const TriggerCronForm = ({
  settings,
  onSettingsChange,
  isReadOnly,
}: TriggerCronFormProps) => {
  // Kept apart from the pattern, which cannot tell a custom schedule from a simple one
  const [editedSchedule, setEditedSchedule] = useState<{
    initialPattern: string;
    triggerSchedule: TriggerSchedule;
  } | null>(null);
  const initialPattern = editedSchedule?.initialPattern ?? settings.pattern;

  const handleTriggerScheduleChange = (triggerSchedule: TriggerSchedule) => {
    setEditedSchedule({ initialPattern, triggerSchedule });
    onSettingsChange({
      pattern: convertScheduleToCronExpression(triggerSchedule),
    });
  };

  return (
    <>
      <TriggerScheduleFields
        key={initialPattern}
        triggerSchedule={
          editedSchedule?.triggerSchedule ??
          convertCronExpressionToSchedule(initialPattern)
        }
        onTriggerScheduleChange={handleTriggerScheduleChange}
        isReadOnly={isReadOnly}
      />
      <TriggerCronSpreadField
        spreadMs={settings.spreadMs}
        onSpreadMsChange={(spreadMs) => onSettingsChange({ spreadMs })}
        isReadOnly={isReadOnly}
      />
    </>
  );
};
