import { exportJWK, generateKeyPair, type JSONWebKeySet, SignJWT } from 'jose';

const KEY_ID = 'key-1';

export const createGoogleChatRequestTokenSigner = async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const googleIdTokenKeys: JSONWebKeySet = {
    keys: [{ ...(await exportJWK(publicKey)), kid: KEY_ID, alg: 'RS256' }],
  };

  return {
    googleIdTokenKeys,
    signRequestToken: ({
      audience,
      email,
    }: {
      audience: string;
      email: string;
    }) =>
      new SignJWT({ email, email_verified: true })
        .setProtectedHeader({ alg: 'RS256', kid: KEY_ID })
        .setIssuer('https://accounts.google.com')
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(privateKey),
  };
};
