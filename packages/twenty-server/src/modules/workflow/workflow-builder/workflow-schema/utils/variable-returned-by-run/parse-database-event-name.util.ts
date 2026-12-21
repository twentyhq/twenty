import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { checkStringIsDatabaseEventAction } from 'src/engine/workspace-event-emitter/utils/check-string-is-database-event-action';

type EventRecordSide = 'before' | 'after';

const EVENT_RECORDS_BY_ACTION: Record<
  DatabaseEventAction,
  { sides: EventRecordSide[]; sidesWithRelations: EventRecordSide[] }
> = {
  [DatabaseEventAction.CREATED]: {
    sides: ['after'],
    sidesWithRelations: ['after'],
  },
  [DatabaseEventAction.UPDATED]: {
    sides: ['before', 'after'],
    sidesWithRelations: ['before', 'after'],
  },
  [DatabaseEventAction.DELETED]: {
    sides: ['before', 'after'],
    sidesWithRelations: ['before'],
  },
  [DatabaseEventAction.DESTROYED]: {
    sides: ['before'],
    sidesWithRelations: ['before'],
  },
  [DatabaseEventAction.RESTORED]: {
    sides: ['before', 'after'],
    sidesWithRelations: ['after'],
  },
  [DatabaseEventAction.UPSERTED]: {
    sides: ['before', 'after'],
    sidesWithRelations: [],
  },
};

export const parseDatabaseEventName = (eventName: string) => {
  const [objectName, action] = eventName.split('.');

  return checkStringIsDatabaseEventAction(action)
    ? { objectName, ...EVENT_RECORDS_BY_ACTION[action] }
    : undefined;
};
