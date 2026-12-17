import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const getInstagramUserName = (
  user: Pick<UnipileUser, 'display_name'>,
): string => (user.display_name ?? '').trim();
