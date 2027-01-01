import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { type UnipileProvider } from 'src/unipile/types/unipile-provider.type';
import { type UnipileUserRelation } from 'src/unipile/types/unipile-user-relation.type';

type UnipileWebhookEventEnvelope = {
  id: string;
  created_at: string;
  account_id: string;
  account_provider: UnipileProvider;
};

export type UnipileWebhookEvent = UnipileWebhookEventEnvelope &
  (
    | { type: 'message.new'; payload: UnipileMessage }
    | { type: 'message.update'; payload: UnipileMessage }
    | {
        type: 'message.delete';
        payload: Pick<UnipileMessage, 'id' | 'chat_id'>;
      }
    | { type: 'message.receipt.read'; payload: UnipileMessageReceipt }
    | { type: 'relation.new'; payload: UnipileUserRelation }
    | {
        type: 'account.status.disconnected' | 'account.status.errored';
        payload: unknown;
      }
  );
