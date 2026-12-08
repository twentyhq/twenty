import { EGRESS_PROXY_TOKEN_HEADER } from '@/logic-function/internal/egress-proxy-token-header';
import { type EgressProxyTokenClaims } from '@/logic-function/egress-proxy-token-claims.type';
import { base64UrlEncode } from '@/utils/base64UrlEncode';

export const signEgressProxyToken = async ({
  claims,
  privateKey,
}: {
  claims: EgressProxyTokenClaims;
  privateKey: CryptoKey;
}): Promise<string> => {
  const signingInput = `${EGRESS_PROXY_TOKEN_HEADER}.${base64UrlEncode(Buffer.from(JSON.stringify(claims)))}`;
  const signature = await crypto.subtle.sign(
    'Ed25519',
    privateKey,
    Buffer.from(signingInput),
  );

  return `${signingInput}.${base64UrlEncode(Buffer.from(signature))}`;
};
