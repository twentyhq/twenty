import { EGRESS_PROXY_TOKEN_HEADER } from '@/logic-function/constants/EgressProxyTokenHeader';
import { egressProxyTokenClaimsSchema } from '@/logic-function/egress-proxy-token-claims.schema';
import { type EgressProxyTokenClaims } from '@/logic-function/egress-proxy-token-claims.type';
import { isDefined } from '@/utils/validation/isDefined';

const parseClaims = (encodedPayload: string): EgressProxyTokenClaims | null => {
  try {
    const result = egressProxyTokenClaimsSchema.safeParse(
      JSON.parse(Buffer.from(encodedPayload, 'base64url').toString()),
    );

    return result.success ? result.data : null;
  } catch {
    return null;
  }
};

export const verifyEgressProxyToken = async ({
  token,
  publicKey,
  nowInSeconds,
}: {
  token: string;
  publicKey: CryptoKey;
  nowInSeconds: number;
}): Promise<EgressProxyTokenClaims | null> => {
  const [header, encodedPayload, encodedSignature, ...extraSegments] =
    token.split('.');

  if (
    header !== EGRESS_PROXY_TOKEN_HEADER ||
    !isDefined(encodedPayload) ||
    !isDefined(encodedSignature) ||
    extraSegments.length > 0
  ) {
    return null;
  }

  const isSignatureValid = await crypto.subtle.verify(
    'Ed25519',
    publicKey,
    Buffer.from(encodedSignature, 'base64url'),
    Buffer.from(`${header}.${encodedPayload}`),
  );

  if (!isSignatureValid) {
    return null;
  }

  const claims = parseClaims(encodedPayload);

  return isDefined(claims) && claims.exp > nowInSeconds ? claims : null;
};
