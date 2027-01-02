import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { TriggerAppEventFields } from '@/triggers/components/TriggerAppEventFields';
import { TriggerConditionInput } from '@/triggers/components/TriggerConditionInput';
import { APP_EVENT_CONDITION_KEYWORDS } from '@/triggers/constants/AppEventConditionKeywords';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { type TriggerAppEventSettings } from '@/triggers/types/TriggerSettings';
import { buildAppEventConditionEditorFields } from '@/triggers/utils/buildAppEventConditionEditorFields';
import { compileAppEventTriggerCondition } from '@/triggers/utils/compileAppEventTriggerCondition';
import { OTHER_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/OtherTriggerTypes';

type TriggerAppEventFormProps = {
  triggerId: string;
  applicationId: string;
  settings: TriggerAppEventSettings;
  onSettingsChange: (update: Partial<TriggerAppEventSettings>) => void;
  isReadOnly: boolean;
};

export const TriggerAppEventForm = ({
  triggerId,
  applicationId,
  settings,
  onSettingsChange,
  isReadOnly,
}: TriggerAppEventFormProps) => {
  const { t } = useLingui();
  const { appEvents } = useAppEvents();
  const appEvent = appEvents.find(
    ({ universalIdentifier }) =>
      universalIdentifier === settings.eventUniversalIdentifier,
  );

  return (
    <>
      <TriggerAppEventFields
        dropdownId={`trigger-app-event-${triggerId}`}
        eventUniversalIdentifier={settings.eventUniversalIdentifier}
        savedEventLabel={OTHER_TRIGGER_TYPES.APP_EVENT.defaultLabel}
        emittingApplicationId={applicationId}
        noAccountLabel={t`All accounts`}
        connectedAccountId={settings.connectedAccountId ?? undefined}
        isReadOnly={isReadOnly}
        onAppEventChange={({ universalIdentifier }) =>
          onSettingsChange({
            eventUniversalIdentifier: universalIdentifier,
            connectedAccountId: null,
            condition: null,
          })
        }
        onConnectedAccountIdChange={(connectedAccountId) =>
          onSettingsChange({
            connectedAccountId: connectedAccountId ?? null,
          })
        }
      />
      {isDefined(appEvent) && (
        <TriggerConditionInput
          key={appEvent.universalIdentifier}
          condition={settings.condition}
          onConditionChange={(condition) => onSettingsChange({ condition })}
          isReadOnly={isReadOnly}
          fields={[]}
          editorFields={buildAppEventConditionEditorFields(appEvent)}
          compileExpression={compileAppEventTriggerCondition}
          keywordDefinitions={APP_EVENT_CONDITION_KEYWORDS}
        />
      )}
    </>
  );
};
