import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { buildInstagramProfileHandle } from 'src/utils/build-instagram-profile-handle.util';

// Unipile names an Instagram account after its username
export const getInstagramAccountHandle = (
  account: Pick<UnipileAccount, 'name'>,
): string | undefined => buildInstagramProfileHandle(account.name);
