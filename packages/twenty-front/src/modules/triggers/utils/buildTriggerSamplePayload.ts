import { isDefined } from 'twenty-shared/utils';

import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { buildRecordEventTriggerSamplePayload } from '@/triggers/utils/buildRecordEventTriggerSamplePayload';
import { buildRouteTriggerSamplePayload } from '@/triggers/utils/buildRouteTriggerSamplePayload';
import { getTriggerRecordEvent } from '@/triggers/utils/getTriggerRecordEvent';
import {
  type AppEventTestPayloadSource,
  getAppEventTestPayload,
} from '@/workflow/workflow-trigger/utils/getAppEventTestPayload';

export const buildTriggerSamplePayload = ({
  settings,
  objectMetadataItems,
  appEvents,
}: {
  settings: TriggerSettings;
  objectMetadataItems: Parameters<
    typeof getTriggerRecordEvent
  >[0]['objectMetadataItems'];
  appEvents: AppEventTestPayloadSource[];
}): object | undefined => {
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
    case 'TriggerAppEventSettings': {
      const appEvent = appEvents.find(
        ({ universalIdentifier }) =>
          universalIdentifier === settings.eventUniversalIdentifier,
      );

      return isDefined(appEvent) ? getAppEventTestPayload(appEvent) : undefined;
    }
  }
};
