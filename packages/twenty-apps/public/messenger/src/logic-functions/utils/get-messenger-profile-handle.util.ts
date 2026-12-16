import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { buildMessengerProfileHandle } from 'src/utils/build-messenger-profile-handle.util';

// The numeric provider id is no username, so users Unipile gives no username get no handle
export const getMessengerProfileHandle = (
  user: Pick<UnipileUser, 'public_identifier' | 'profile_url'>,
): string | undefined =>
  buildMessengerProfileHandle(user.public_identifier) ??
  buildMessengerProfileHandle(user.profile_url);
