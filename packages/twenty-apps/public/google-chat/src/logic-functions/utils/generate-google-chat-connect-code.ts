import { randomInt } from 'node:crypto';

// No 0, O, 1 or I: the code is read off a screen and typed into a chat
const CONNECT_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CONNECT_CODE_GROUP_COUNT = 3;
const CONNECT_CODE_GROUP_LENGTH = 4;

export const generateGoogleChatConnectCode = (): string =>
  Array.from({ length: CONNECT_CODE_GROUP_COUNT }, () =>
    Array.from(
      { length: CONNECT_CODE_GROUP_LENGTH },
      () => CONNECT_CODE_ALPHABET[randomInt(CONNECT_CODE_ALPHABET.length)],
    ).join(''),
  ).join('-');
