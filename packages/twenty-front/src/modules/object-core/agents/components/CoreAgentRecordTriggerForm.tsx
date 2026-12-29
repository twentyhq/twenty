import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { CoreAgentTriggerConditionInput } from '@/object-core/agents/components/CoreAgentTriggerConditionInput';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { TriggerRecordEventFields } from '@/triggers/components/TriggerRecordEventFields';
import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';
import { getTriggerWatchedFieldMetadataIds } from '@/triggers/utils/getTriggerWatchedFieldMetadataIds';
import { getTriggerWatchedFieldNames } from '@/triggers/utils/getTriggerWatchedFieldNames';
import { RECORD_IS_UPDATED_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/RecordIsUpdatedTrigger';

type CoreAgentRecordTriggerFormProps = {
  triggerId: string;
  settings: TriggerDatabaseEventSettings;
  onSettingsChange: (nextSettings: TriggerDatabaseEventSettings) => void;
  isReadOnly: boolean;
};

export const CoreAgentRecordTriggerForm = ({
  triggerId,
  settings,
  onSettingsChange,
  isReadOnly,
}: CoreAgentRecordTriggerFormProps) => {
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const objectMetadataItem = objectMetadataItems.find(
    ({ id }) => id === settings.objectMetadataId,
  );

  const handleObjectNameSingularChange = (objectNameSingular: string) => {
    const nextObjectMetadataItem = objectMetadataItems.find(
      ({ nameSingular }) => nameSingular === objectNameSingular,
    );

    // Without an object, the trigger would listen to every object
    if (!isDefined(nextObjectMetadataItem)) {
      return;
    }

    onSettingsChange({
      ...settings,
      objectMetadataId: nextObjectMetadataItem.id,
      watchedFieldMetadataIds: null,
      condition: null,
    });
  };

  return (
    <TriggerRecordEventFields
      dropdownId={`core-agent-trigger-record-type-${triggerId}`}
      objectNameSingular={objectMetadataItem?.nameSingular ?? ''}
      onObjectNameSingularChange={handleObjectNameSingularChange}
      updatedFields={getTriggerWatchedFieldNames({
        objectMetadataItem,
        watchedFieldMetadataIds: settings.watchedFieldMetadataIds,
      })}
      onUpdatedFieldsChange={(fieldNames) =>
        isDefined(objectMetadataItem) &&
        onSettingsChange({
          ...settings,
          watchedFieldMetadataIds: getTriggerWatchedFieldMetadataIds({
            objectMetadataItem,
            fieldNames,
          }),
        })
      }
      hasUpdatedFields={settings.action === RECORD_IS_UPDATED_TRIGGER.event}
      renderCondition={(selectedObjectMetadataItem) => (
        <CoreAgentTriggerConditionInput
          key={selectedObjectMetadataItem.id}
          objectMetadataItem={selectedObjectMetadataItem}
          condition={settings.condition ?? ''}
          onConditionChange={(condition) =>
            onSettingsChange({
              ...settings,
              condition: isNonEmptyString(condition.trim()) ? condition : null,
            })
          }
          isReadOnly={isReadOnly}
        />
      )}
      isReadOnly={isReadOnly}
    />
  );
};
