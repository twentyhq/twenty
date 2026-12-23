import { MESSENGER_INITIAL_SYNC_MAX_WAIT_MILLISECONDS } from 'src/constants/messenger-history-import.constant';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';

// Until Unipile has downloaded the account's history, its chats only hold part of their messages
export const isMessengerInitialSyncInProgress = ({
  initial_sync: initialSync,
  created_at: createdAt,
}: Pick<UnipileAccount, 'initial_sync' | 'created_at'>): boolean => {
  if (initialSync?.status !== 'pending' && initialSync?.status !== 'running') {
    return false;
  }

  const startedAtMs = Date.parse(initialSync.started_at ?? createdAt);

  return (
    Date.now() - startedAtMs <= MESSENGER_INITIAL_SYNC_MAX_WAIT_MILLISECONDS
  );
};
