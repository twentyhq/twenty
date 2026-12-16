import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

export const formatInstagramHandle = (handle: string): string => {
  const username = getInstagramUsername(handle);

  return username === undefined ? handle : `@${username}`;
};
