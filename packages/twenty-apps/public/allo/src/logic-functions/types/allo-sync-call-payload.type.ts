import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';

export type AlloSyncCallPayload = {
  connectedAccountId: string;
  call: AlloCallCompletedEvent;
  delayedAttemptCount: number;
};
