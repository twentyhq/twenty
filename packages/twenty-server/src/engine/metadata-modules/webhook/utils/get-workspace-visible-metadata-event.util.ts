import { isDefined } from 'twenty-shared/utils';

import { type CallMetadataWebhookJobData } from 'src/engine/metadata-modules/webhook/types/webhook-job-data.type';
import { getMetadataEventVisibility } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-visibility.util';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

export const getWorkspaceVisibleMetadataEvent = (
  event: MetadataEvent,
  { before, after } = getMetadataEventVisibility(event),
): CallMetadataWebhookJobData['event'] | undefined => {
  if (isDefined(event.type === 'deleted' ? before : after)) {
    return undefined;
  }

  if (event.type === 'updated' && isDefined(before)) {
    return { ...event, properties: { after: event.properties.after } };
  }

  return event;
};
