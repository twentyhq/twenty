import { type SyncFirefliesCallResult } from 'src/logic-functions/types/sync-fireflies-call-result.type';

export type FirefliesWebhookEventJobResult =
  | SyncFirefliesCallResult
  | { status: 'requeued' };
