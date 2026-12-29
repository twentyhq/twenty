import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type PendingWakeUpEvent } from 'src/engine/core-modules/pending-wake-up/types/pending-wake-up-event.type';

export type PendingWakeUpOutcome =
  | { type: 'TIME_ELAPSED' }
  | { type: 'EVENT_RECEIVED'; event: PendingWakeUpEvent }
  | { type: 'EXPIRED' }
  | { type: 'ANSWERED'; answer: PendingWakeUpAnswer };

// what the answer settled, or why it could not be delivered
export type PendingWakeUpAnswer =
  | {
      result: object;
      answeredBy?: {
        userWorkspaceId: string;
        applicationId: string | null;
        limits?: AccessLimit[];
      };
    }
  | { error: string };
