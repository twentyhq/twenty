import { type FirefliesSyncableField } from 'src/logic-functions/types/fireflies-syncable-field.type';

export type FirefliesWebhookPayload = {
  event: string;
  meeting_id: string;
  timestamp?: number;
  client_reference_id?: string | null;
};

export type FirefliesWebhookResult =
  | { action: 'enqueued'; field: FirefliesSyncableField; meetingId: string }
  | { skipped: true; reason: string; meetingId?: string }
  | { error: string; meetingId?: string };
