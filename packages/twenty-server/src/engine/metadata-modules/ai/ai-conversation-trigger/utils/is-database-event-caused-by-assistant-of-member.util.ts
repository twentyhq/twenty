import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findDatabaseEventActor } from 'src/engine/workspace-event-emitter/utils/find-database-event-actor.util';

// Covers every conversation of the member, so two of them cannot keep waking each other
export const isDatabaseEventCausedByAssistantOfMember = ({
  event,
  eventName,
  workspaceMemberId,
}: {
  event: ObjectRecordEvent;
  eventName: string;
  workspaceMemberId: string;
}): boolean => {
  const actor = findDatabaseEventActor({ event, eventName });

  return (
    isDefined(actor) &&
    actor.source === FieldActorSource.AGENT &&
    actor.workspaceMemberId === workspaceMemberId
  );
};
