const PEM_BOUNDARY_REGEX = /-----[A-Z ]+-----/g;

export const importEgressProxyTokenKey = ({
  key,
  usage,
}: {
  key: string;
  usage: 'sign' | 'verify';
}): Promise<CryptoKey> =>
  crypto.subtle.importKey(
    usage === 'sign' ? 'pkcs8' : 'spki',
    Buffer.from(key.replace(PEM_BOUNDARY_REGEX, ''), 'base64'),
    'Ed25519',
    false,
    [usage],
  );
