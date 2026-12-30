import { TriggerAppEventForm } from '@/triggers/components/TriggerAppEventForm';
import { TriggerCronForm } from '@/triggers/components/TriggerCronForm';
import { TriggerRecordEventForm } from '@/triggers/components/TriggerRecordEventForm';
import { TriggerRouteForm } from '@/triggers/components/TriggerRouteForm';
import { TriggerSampleInput } from '@/triggers/components/TriggerSampleInput';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { type TriggerTargetDefinition } from '@/triggers/types/TriggerTargetDefinition';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';

type TriggerFormProps = {
  triggerId: string;
  applicationId: string;
  targetDefinition: TriggerTargetDefinition;
  settings: TriggerSettings;
  isReadOnly: boolean;
  onSettingsChange: (update: Partial<TriggerSettings>) => void;
};

export const TriggerForm = ({
  triggerId,
  applicationId,
  targetDefinition,
  settings,
  isReadOnly,
  onSettingsChange,
}: TriggerFormProps) => (
  <WorkflowStepBody>
    {settings.__typename === 'TriggerCronSettings' && (
      <TriggerCronForm
        settings={settings}
        isReadOnly={isReadOnly}
        onSettingsChange={onSettingsChange}
      />
    )}
    {settings.__typename === 'TriggerDatabaseEventSettings' && (
      <TriggerRecordEventForm
        triggerId={triggerId}
        settings={settings}
        wildcardUnavailableReason={targetDefinition.wildcardUnavailableReason}
        isReadOnly={isReadOnly}
        onSettingsChange={onSettingsChange}
      />
    )}
    {settings.__typename === 'TriggerAppEventSettings' && (
      <TriggerAppEventForm
        triggerId={triggerId}
        applicationId={applicationId}
        settings={settings}
        isReadOnly={isReadOnly}
        onSettingsChange={onSettingsChange}
      />
    )}
    {settings.__typename === 'TriggerRouteSettings' && (
      <TriggerRouteForm
        triggerId={triggerId}
        settings={settings}
        isReadOnly={isReadOnly}
        onSettingsChange={onSettingsChange}
      />
    )}
    {targetDefinition.hasSampleInput && (
      <TriggerSampleInput settings={settings} />
    )}
  </WorkflowStepBody>
);
