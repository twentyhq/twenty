import { isDefined } from 'twenty-shared/utils';

import { getRequiredPermissionFlagForBroadcastEntityName } from 'src/engine/subscriptions/constants/required-permission-flag-by-broadcast-entity-name.constant';
import { computeRecipientDifference } from 'src/engine/subscriptions/metadata-event/utils/compute-recipient-difference.util';
import { type MetadataEventRestriction } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-visibility.util';
import { pickBroadcastEventProperties } from 'src/engine/subscriptions/utils/pick-broadcast-event-properties.util';
import { type WorkspaceBroadcastEvent } from 'src/engine/subscriptions/workspace-event-broadcaster/types/workspace-broadcast-event.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

export const buildMetadataBroadcastEvents = ({
  event,
  before,
  after,
  sharedUserWorkspaceIdsByMetadataId,
}: {
  event: MetadataEvent;
  before: MetadataEventRestriction | undefined;
  after: MetadataEventRestriction | undefined;
  sharedUserWorkspaceIdsByMetadataId: Map<string, Set<string>>;
}): WorkspaceBroadcastEvent[] => {
  const getRecipients = (restriction: MetadataEventRestriction | undefined) => {
    if (!isDefined(restriction)) {
      return undefined;
    }

    const recipients = new Set(
      isDefined(restriction.metadataId)
        ? sharedUserWorkspaceIdsByMetadataId.get(restriction.metadataId)
        : undefined,
    );

    if (isDefined(restriction.ownerUserWorkspaceId)) {
      recipients.add(restriction.ownerUserWorkspaceId);
    }

    return recipients;
  };

  const recipientsBefore = getRecipients(before);
  const recipientsAfter = getRecipients(after);
  const properties = pickBroadcastEventProperties({
    entityName: event.metadataName,
    properties: event.properties,
  });
  const broadcastEvent: WorkspaceBroadcastEvent = {
    type: event.type,
    entityName: event.metadataName,
    recordId: event.recordId,
    properties,
    requiredPermissionFlag: getRequiredPermissionFlagForBroadcastEntityName(
      event.metadataName,
    ),
  };

  if (!isDefined(before) && !isDefined(after)) {
    return [broadcastEvent];
  }

  if (event.type !== 'updated') {
    const recipients =
      event.type === 'deleted' ? recipientsBefore : recipientsAfter;

    return [
      {
        ...broadcastEvent,
        recipientUserWorkspaceIds: recipients && [...recipients],
      },
    ];
  }

  const gained = computeRecipientDifference({
    recipients: recipientsAfter,
    excluding: recipientsBefore,
  });
  const lost = computeRecipientDifference({
    recipients: recipientsBefore,
    excluding: recipientsAfter,
  });
  const restrictedRecipients = recipientsBefore ?? recipientsAfter;
  const retained =
    isDefined(recipientsBefore) && isDefined(recipientsAfter)
      ? [...recipientsAfter].filter((id) => recipientsBefore.has(id))
      : restrictedRecipients && [...restrictedRecipients];
  const events: WorkspaceBroadcastEvent[] = [];

  if (!isDefined(retained) || retained.length > 0) {
    events.push({ ...broadcastEvent, recipientUserWorkspaceIds: retained });
  }

  if (isDefined(gained)) {
    events.push({
      ...broadcastEvent,
      ...gained,
      properties: { after: properties.after },
    });
  }

  if (isDefined(lost)) {
    events.push({
      ...broadcastEvent,
      ...lost,
      type: 'deleted',
      properties: {},
    });
  }

  return events;
};
