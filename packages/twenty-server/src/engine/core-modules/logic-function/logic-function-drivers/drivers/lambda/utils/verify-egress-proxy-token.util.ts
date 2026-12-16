import { EGRESS_PROXY_TOKEN_HEADER } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/egress-proxy-token-header.constant';
import { egressProxyTokenClaimsSchema } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/zod-schemas/egress-proxy-token-claims.zod-schema';
import { type EgressProxyTokenClaims } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/egress-proxy-token-claims.type';
import { isDefined } from 'twenty-shared/utils';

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
  publicKeys,
  nowInSeconds,
}: {
  token: string;
  publicKeys: CryptoKey[];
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

  const signature = Buffer.from(encodedSignature, 'base64url');
  const signedData = Buffer.from(`${header}.${encodedPayload}`);
  const signatureChecks = await Promise.all(
    publicKeys.map((publicKey) =>
      crypto.subtle.verify('Ed25519', publicKey, signature, signedData),
    ),
  );

  if (!signatureChecks.includes(true)) {
    return null;
  }

  const claims = parseClaims(encodedPayload);

  return isDefined(claims) && claims.exp > nowInSeconds ? claims : null;
};
