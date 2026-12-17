import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { buildInstagramProfileHandle } from 'src/utils/build-instagram-profile-handle.util';

// The numeric provider id is no username, so users Unipile gives no username get no handle
export const getInstagramProfileHandle = (
  user: Pick<UnipileUser, 'public_identifier' | 'profile_url'>,
): string | undefined =>
  buildInstagramProfileHandle(user.public_identifier) ??
  buildInstagramProfileHandle(user.profile_url);
