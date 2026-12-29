import { type MessageDescriptor } from '@lingui/core';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { TriggerRecordConditionInput } from '@/triggers/components/TriggerRecordConditionInput';
import { TriggerRecordEventActionSelect } from '@/triggers/components/TriggerRecordEventActionSelect';
import { TriggerRecordEventFields } from '@/triggers/components/TriggerRecordEventFields';
import { TriggerSwitchField } from '@/triggers/components/TriggerSwitchField';
import { TRIGGER_WILDCARD } from '@/triggers/constants/TriggerWildcard';
import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';
import { canTriggerActionWatchFields } from '@/triggers/utils/canTriggerActionWatchFields';
import { getTriggerWatchedFieldMetadataIds } from '@/triggers/utils/getTriggerWatchedFieldMetadataIds';
import { getTriggerWatchedFieldNames } from '@/triggers/utils/getTriggerWatchedFieldNames';

type TriggerRecordEventFormProps = {
  triggerId: string;
  settings: TriggerDatabaseEventSettings;
  wildcardUnavailableReason: MessageDescriptor | null;
  onSettingsChange: (nextSettings: TriggerDatabaseEventSettings) => void;
  isReadOnly: boolean;
};

export const TriggerRecordEventForm = ({
  triggerId,
  settings,
  wildcardUnavailableReason,
  onSettingsChange,
  isReadOnly,
}: TriggerRecordEventFormProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const objectMetadataItem = objectMetadataItems.find(
    ({ id }) => id === settings.objectMetadataId,
  );
  const objectNameSingular = isDefined(settings.objectMetadataId)
    ? (objectMetadataItem?.nameSingular ?? '')
    : TRIGGER_WILDCARD;

  const handleActionChange = (action: string | null) =>
    onSettingsChange({
      ...settings,
      action,
      watchedFieldMetadataIds: canTriggerActionWatchFields(action)
        ? settings.watchedFieldMetadataIds
        : null,
    });

  const handleObjectNameSingularChange = (nextObjectNameSingular: string) => {
    const nextObjectMetadataItem = objectMetadataItems.find(
      ({ nameSingular }) => nameSingular === nextObjectNameSingular,
    );

    // Without an object, the trigger would listen to every object
    if (
      !isDefined(nextObjectMetadataItem) &&
      nextObjectNameSingular !== TRIGGER_WILDCARD
    ) {
      return;
    }

    onSettingsChange({
      ...settings,
      objectMetadataId: nextObjectMetadataItem?.id ?? null,
      watchedFieldMetadataIds: null,
      condition: null,
    });
  };

  return (
    <>
      <TriggerRecordEventActionSelect
        dropdownId={`trigger-record-event-action-${triggerId}`}
        action={settings.action}
        wildcardUnavailableReason={wildcardUnavailableReason}
        onActionChange={handleActionChange}
        isReadOnly={isReadOnly}
      />
      <TriggerRecordEventFields
        dropdownId={`trigger-record-type-${triggerId}`}
        objectNameSingular={objectNameSingular}
        onObjectNameSingularChange={handleObjectNameSingularChange}
        everyObjectOption={{
          label: t`All objects`,
          value: TRIGGER_WILDCARD,
          disabled: isDefined(wildcardUnavailableReason),
          description: isDefined(wildcardUnavailableReason)
            ? t(wildcardUnavailableReason)
            : undefined,
        }}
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
        hasUpdatedFields={canTriggerActionWatchFields(settings.action)}
        renderCondition={(selectedObjectMetadataItem) => (
          <TriggerRecordConditionInput
            key={selectedObjectMetadataItem.id}
            objectMetadataItem={selectedObjectMetadataItem}
            condition={settings.condition}
            onConditionChange={(condition) =>
              onSettingsChange({ ...settings, condition })
            }
            isReadOnly={isReadOnly}
          />
        )}
        isReadOnly={isReadOnly}
      />
      <TriggerSwitchField
        label={t`Group records`}
        description={t`Run once for the records changed together, instead of once per record`}
        isChecked={settings.batchMode ?? false}
        onCheckedChange={(isChecked) =>
          onSettingsChange({ ...settings, batchMode: isChecked ? true : null })
        }
        isReadOnly={isReadOnly}
      />
    </>
  );
};
