import { encodeBase64Url } from './encodeBase64Url';

export const createCodeChallenge = async (
  codeVerifier: string,
): Promise<string> => {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(codeVerifier),
  );

  return encodeBase64Url(new Uint8Array(digest));
};
