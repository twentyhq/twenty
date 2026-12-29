import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { buildRecordEventTriggerSamplePayload } from '@/triggers/utils/buildRecordEventTriggerSamplePayload';
import { buildRouteTriggerSamplePayload } from '@/triggers/utils/buildRouteTriggerSamplePayload';
import { getTriggerRecordEvent } from '@/triggers/utils/getTriggerRecordEvent';
import { getAppEventTestPayload } from '@/workflow/workflow-trigger/utils/getAppEventTestPayload';

export const useBuildTriggerSamplePayload = () => {
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const { appEvents } = useAppEvents();

  const buildTriggerSamplePayload = (settings: TriggerSettings): object => {
    switch (settings.__typename) {
      case 'TriggerCronSettings':
        return {};
      case 'TriggerRouteSettings':
        return buildRouteTriggerSamplePayload(settings);
      case 'TriggerDatabaseEventSettings':
        return buildRecordEventTriggerSamplePayload({
          recordEvent: getTriggerRecordEvent({ settings, objectMetadataItems }),
          isBatched: settings.batchMode ?? false,
        });
      case 'TriggerAppEventSettings':
        return getAppEventTestPayload(
          appEvents.find(
            ({ universalIdentifier }) =>
              universalIdentifier === settings.eventUniversalIdentifier,
          ) ?? { name: '', schema: {} },
        );
    }
  };

  return { buildTriggerSamplePayload };
};
