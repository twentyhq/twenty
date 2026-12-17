import { getMessengerUsername } from 'src/utils/get-messenger-username.util';

export const formatMessengerHandle = (handle: string): string => {
  const username = getMessengerUsername(handle);

  return username === undefined ? handle : `@${username}`;
};
