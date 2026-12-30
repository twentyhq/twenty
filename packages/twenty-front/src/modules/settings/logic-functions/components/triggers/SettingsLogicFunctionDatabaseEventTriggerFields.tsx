import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { SettingsDatabaseEventsForm } from '@/settings/components/SettingsDatabaseEventsForm';
import { SettingsLogicFunctionTriggerPayloadFormat } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerPayloadFormat';
import { getTriggerRecordEvent } from '@/settings/logic-functions/utils/getTriggerRecordEvent';
import { buildDatabaseEventPayload } from '@/settings/logic-functions/utils/getTriggerSamplePayload';
import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

const WILDCARD = '*';

type SettingsLogicFunctionDatabaseEventTriggerFieldsProps = {
  triggerId: string;
  settings: TriggerDatabaseEventSettings;
  onChange: (settings: TriggerDatabaseEventSettings) => void;
  onRemove: () => void;
  readonly: boolean;
};

export const SettingsLogicFunctionDatabaseEventTriggerFields = ({
  triggerId,
  settings,
  onChange,
  onRemove,
  readonly,
}: SettingsLogicFunctionDatabaseEventTriggerFieldsProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const recordEvent = getTriggerRecordEvent({ settings, objectMetadataItems });

  const handleObjectChange = (objectNameSingular: string | null) => {
    const objectMetadataItem = objectMetadataItems.find(
      ({ nameSingular }) => nameSingular === objectNameSingular,
    );

    if (!isDefined(objectMetadataItem) && objectNameSingular !== WILDCARD) {
      return;
    }

    onChange({
      ...settings,
      objectMetadataId: objectMetadataItem?.id ?? null,
      watchedFieldMetadataIds: null,
      condition: null,
    });
  };

  const handleActionChange = (action: string | null) =>
    onChange({
      ...settings,
      action: action === WILDCARD ? null : action,
      watchedFieldMetadataIds: null,
    });

  return (
    <>
      <SettingsDatabaseEventsForm
        dropdownIdSuffix={`-${triggerId}`}
        events={[recordEvent]}
        updateOperation={(_, field, fieldValue) =>
          field === 'object'
            ? handleObjectChange(fieldValue)
            : handleActionChange(fieldValue)
        }
        removeOperation={onRemove}
        disabled={readonly}
      />
      <SettingsLogicFunctionTriggerPayloadFormat
        payload={buildDatabaseEventPayload(recordEvent)}
        hint={t`Your handler receives this event object. "after" holds the new state, "before" the previous one (null for created), and "updatedFields" lists the field names that changed on update.`}
      />
    </>
  );
};
