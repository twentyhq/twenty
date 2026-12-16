import { isDefined } from 'twenty-shared/utils';

import { type MetadataEventRestriction } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { type WorkspaceBroadcastEvent } from 'src/engine/subscriptions/workspace-event-broadcaster/types/workspace-broadcast-event.type';

export const getMetadataEventForUser = ({
  event,
  userWorkspaceId,
  sharedMetadataIds,
}: {
  event: WorkspaceBroadcastEvent;
  userWorkspaceId: string | undefined;
  sharedMetadataIds?: Set<string>;
}): WorkspaceBroadcastEvent | undefined => {
  const { before, after } = event.visibility ?? {};

  if (!isDefined(before) && !isDefined(after)) {
    return event;
  }

  const canRead = (restriction: MetadataEventRestriction | undefined) =>
    !isDefined(restriction) ||
    (isDefined(userWorkspaceId) &&
      (restriction.ownerUserWorkspaceId === userWorkspaceId ||
        (isDefined(restriction.metadataId) &&
          sharedMetadataIds?.has(restriction.metadataId) === true)));

  if (event.type === 'deleted') {
    return canRead(before) ? event : undefined;
  }

  if (!canRead(after)) {
    return event.type === 'updated' && canRead(before)
      ? { ...event, type: 'deleted', properties: {} }
      : undefined;
  }

  return canRead(before)
    ? event
    : { ...event, properties: { after: event.properties.after } };
};
