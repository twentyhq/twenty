import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageReadReceipt } from 'src/unipile/types/unipile-message-read-receipt.type';
import { type UnipileProvider } from 'src/unipile/types/unipile-provider.type';

type UnipileWebhookEventEnvelope = {
  id: string;
  created_at: string;
  account_id: string;
  account_provider: UnipileProvider;
};

export type UnipileWebhookEvent = UnipileWebhookEventEnvelope &
  (
    | { type: 'message.new'; payload: UnipileMessage }
    | { type: 'message.receipt.read'; payload: UnipileMessageReadReceipt }
    | {
        type:
          | 'account.status.disconnected'
          | 'account.status.errored'
          | 'account.initial_sync.completed';
        payload: unknown;
      }
  );
