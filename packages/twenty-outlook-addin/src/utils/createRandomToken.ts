import { encodeBase64Url } from './encodeBase64Url';

export const createRandomToken = (): string =>
  encodeBase64Url(crypto.getRandomValues(new Uint8Array(32)));
