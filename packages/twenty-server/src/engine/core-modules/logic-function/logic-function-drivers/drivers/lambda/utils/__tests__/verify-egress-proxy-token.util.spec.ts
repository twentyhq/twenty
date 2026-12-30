import { EGRESS_PROXY_TOKEN_HEADER } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/egress-proxy-token-header.constant';
import { type EgressProxyTokenClaims } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/egress-proxy-token-claims.type';
import { importEgressProxyTokenKey } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/import-egress-proxy-token-key.util';
import { signEgressProxyToken } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/sign-egress-proxy-token.util';
import { verifyEgressProxyToken } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/verify-egress-proxy-token.util';

const NOW_IN_SECONDS = 1_800_000_000;

const CLAIMS: EgressProxyTokenClaims = {
  workspaceId: 'workspace-id',
  logicFunctionId: 'logic-function-id',
  allowedOutboundHosts: ['api.example.com'],
  exp: NOW_IN_SECONDS + 60,
};

const generateKeys = () =>
  crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);

const toPem = ({ label, key }: { label: string; key: ArrayBuffer }) =>
  `-----BEGIN ${label}-----\n${Buffer.from(key).toString('base64')}\n-----END ${label}-----\n`;

describe('verifyEgressProxyToken', () => {
  it('returns the claims of a token signed with the matching key', async () => {
    const { privateKey, publicKey } = await generateKeys();
    const token = await signEgressProxyToken({ claims: CLAIMS, privateKey });

    expect(
      await verifyEgressProxyToken({
        token,
        publicKeys: [publicKey],
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toEqual(CLAIMS);
  });

  it.each([null, 'any-host'])(
    'refuses a validly signed token whose host list is %j',
    async (allowedOutboundHosts) => {
      const { privateKey, publicKey } = await generateKeys();
      const signingInput = `${EGRESS_PROXY_TOKEN_HEADER}.${Buffer.from(
        JSON.stringify({ ...CLAIMS, allowedOutboundHosts }),
      ).toString('base64url')}`;
      const signature = await crypto.subtle.sign(
        'Ed25519',
        privateKey,
        Buffer.from(signingInput),
      );

      expect(
        await verifyEgressProxyToken({
          token: `${signingInput}.${Buffer.from(signature).toString('base64url')}`,
          publicKeys: [publicKey],
          nowInSeconds: NOW_IN_SECONDS,
        }),
      ).toBeNull();
    },
  );

  it('returns the claims of a token that allows any public host', async () => {
    const { privateKey, publicKey } = await generateKeys();
    const claims = {
      ...CLAIMS,
      allowedOutboundHosts: 'any-public-host' as const,
    };

    expect(
      await verifyEgressProxyToken({
        token: await signEgressProxyToken({ claims, privateKey }),
        publicKeys: [publicKey],
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toEqual(claims);
  });

  it('accepts keys given as PEM or as their base64 body', async () => {
    const { privateKey, publicKey } = await crypto.subtle.generateKey(
      'Ed25519',
      true,
      ['sign', 'verify'],
    );
    const exportedPrivateKey = await crypto.subtle.exportKey(
      'pkcs8',
      privateKey,
    );
    const exportedPublicKey = await crypto.subtle.exportKey('spki', publicKey);

    const token = await signEgressProxyToken({
      claims: CLAIMS,
      privateKey: await importEgressProxyTokenKey({
        key: Buffer.from(exportedPrivateKey).toString('base64'),
        usage: 'sign',
      }),
    });

    expect(
      await verifyEgressProxyToken({
        token,
        publicKeys: [
          await importEgressProxyTokenKey({
            key: toPem({ label: 'PUBLIC KEY', key: exportedPublicKey }),
            usage: 'verify',
          }),
        ],
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toEqual(CLAIMS);
  });

  it('accepts a token signed with any of the keys', async () => {
    const previousKeys = await generateKeys();
    const nextKeys = await generateKeys();
    const token = await signEgressProxyToken({
      claims: CLAIMS,
      privateKey: nextKeys.privateKey,
    });

    expect(
      await verifyEgressProxyToken({
        token,
        publicKeys: [previousKeys.publicKey, nextKeys.publicKey],
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toEqual(CLAIMS);
  });

  it('refuses an expired token', async () => {
    const { privateKey, publicKey } = await generateKeys();
    const token = await signEgressProxyToken({ claims: CLAIMS, privateKey });

    expect(
      await verifyEgressProxyToken({
        token,
        publicKeys: [publicKey],
        nowInSeconds: CLAIMS.exp,
      }),
    ).toBeNull();
  });

  it('refuses a token signed with another key', async () => {
    const { privateKey } = await generateKeys();
    const { publicKey } = await generateKeys();
    const token = await signEgressProxyToken({ claims: CLAIMS, privateKey });

    expect(
      await verifyEgressProxyToken({
        token,
        publicKeys: [publicKey],
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBeNull();
  });

  it('refuses a token whose host list was edited', async () => {
    const { privateKey, publicKey } = await generateKeys();
    const [header, , signature] = (
      await signEgressProxyToken({ claims: CLAIMS, privateKey })
    ).split('.');
    const editedPayload = Buffer.from(
      JSON.stringify({ ...CLAIMS, allowedOutboundHosts: null }),
    ).toString('base64url');

    expect(
      await verifyEgressProxyToken({
        token: `${header}.${editedPayload}.${signature}`,
        publicKeys: [publicKey],
        nowInSeconds: NOW_IN_SECONDS,
      }),
    ).toBeNull();
  });

  it.each(['', 'not-a-token', 'a.b', 'a.b.c.d'])(
    'refuses the malformed token %p',
    async (token) => {
      const { publicKey } = await generateKeys();

      expect(
        await verifyEgressProxyToken({
          token,
          publicKeys: [publicKey],
          nowInSeconds: NOW_IN_SECONDS,
        }),
      ).toBeNull();
    },
  );
});
