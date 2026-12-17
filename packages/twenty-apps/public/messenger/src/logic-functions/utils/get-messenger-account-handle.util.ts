import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { buildMessengerProfileHandle } from 'src/utils/build-messenger-profile-handle.util';

// Unipile names a Messenger account after its username
export const getMessengerAccountHandle = (
  account: Pick<UnipileAccount, 'name'>,
): string | undefined => buildMessengerProfileHandle(account.name);
