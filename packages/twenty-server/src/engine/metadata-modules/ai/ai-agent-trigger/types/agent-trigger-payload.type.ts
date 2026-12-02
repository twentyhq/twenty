import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';

export type AgentTriggerPayload =
  | {
      type: 'DATABASE_EVENT';
      eventName: string;
      objectNameSingular: string;
      events: ObjectRecordEvent[];
    }
  | {
      type: 'CRON';
      firedAt: string;
    }
  | {
      type: 'APP_EVENT';
      occurrence: EventOccurrence;
    };
