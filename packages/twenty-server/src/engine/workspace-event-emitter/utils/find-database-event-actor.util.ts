import type { ObjectRecordEvent } from 'twenty-shared/database-events';
import type { ActorMetadata } from 'twenty-shared/types';

import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';

type RecordWithActors = {
  createdBy?: ActorMetadata | null;
  updatedBy?: ActorMetadata | null;
};

// Deletions keep the last updater, so only creations and updates can be attributed
export const findDatabaseEventActor = ({
  event,
  eventName,
}: {
  event: ObjectRecordEvent;
  eventName: string;
}): ActorMetadata | undefined => {
  const { action } = parseEventNameOrThrow(eventName);
  const { after } = event.properties as { after?: RecordWithActors };

  switch (action) {
    case 'created':
      return after?.createdBy ?? undefined;
    case 'updated':
    case 'upserted':
      return after?.updatedBy ?? undefined;
    default:
      return undefined;
  }
};
