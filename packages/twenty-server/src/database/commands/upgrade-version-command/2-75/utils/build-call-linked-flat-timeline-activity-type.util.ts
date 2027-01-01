import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { v4 } from 'uuid';

import { CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-linked-timeline-activity-type-universal-identifier.constant';
import { CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-timeline-activity-renderer-universal-identifier.constant';
import { type FlatTimelineActivityType } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type.type';

export const buildCallLinkedFlatTimelineActivityType = ({
  workspaceId,
  applicationId,
  now,
}: {
  workspaceId: string;
  applicationId: string;
  now: string;
}): FlatTimelineActivityType => ({
  id: v4(),
  workspaceId,
  applicationId,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  universalIdentifier: CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER,
  name: 'callLinked',
  label: 'made or received a call',
  action: 'linked',
  icon: 'IconPhone',
  frontComponentUniversalIdentifier:
    CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: STANDARD_OBJECTS.call.universalIdentifier,
  targetRelationFieldUniversalIdentifier:
    STANDARD_OBJECTS.call.fields.callTargets.universalIdentifier,
  triggerFieldUniversalIdentifiers: null,
  happensAtFieldUniversalIdentifier:
    STANDARD_OBJECTS.call.fields.startedAt.universalIdentifier,
  replacesTimelineActivityTypeUniversalIdentifier: null,
  isActive: true,
  overrides: null,
  createdAt: now,
  updatedAt: now,
});
