import { EGRESS_PROXY_TOKEN_HEADER } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/egress-proxy-token-header.constant';
import { type EgressProxyTokenClaims } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/egress-proxy-token-claims.type';
import { base64UrlEncode } from 'twenty-shared/utils';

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
