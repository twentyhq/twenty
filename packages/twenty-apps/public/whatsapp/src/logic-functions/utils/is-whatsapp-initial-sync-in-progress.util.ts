import { WHATSAPP_INITIAL_SYNC_MAX_WAIT_MILLISECONDS } from 'src/constants/whatsapp-initial-sync-max-wait-milliseconds.constant';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';

// Until Unipile has downloaded the account's history, its chats only hold part of their messages
export const isWhatsappInitialSyncInProgress = ({
  initial_sync: initialSync,
  created_at: createdAt,
}: Pick<UnipileAccount, 'initial_sync' | 'created_at'>): boolean => {
  if (initialSync?.status !== 'pending' && initialSync?.status !== 'running') {
    return false;
  }

  const startedAtMs = Date.parse(initialSync.started_at ?? createdAt);

  return (
    Date.now() - startedAtMs <= WHATSAPP_INITIAL_SYNC_MAX_WAIT_MILLISECONDS
  );
};
