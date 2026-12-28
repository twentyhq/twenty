import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { findDatabaseEventActor } from 'src/engine/workspace-event-emitter/utils/find-database-event-actor.util';

export const isDatabaseEventCausedByAgent = ({
  event,
  eventName,
  agentId,
}: {
  event: ObjectRecordEvent;
  eventName: string;
  agentId: string;
}): boolean =>
  findDatabaseEventActor({ event, eventName })?.context?.agentId === agentId;
