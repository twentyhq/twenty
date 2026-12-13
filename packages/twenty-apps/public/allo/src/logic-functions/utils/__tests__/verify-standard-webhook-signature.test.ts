import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

const SIGNING_KEY = Buffer.from('allo-test-signing-key');
const SIGNING_SECRET = `whsec_${SIGNING_KEY.toString('base64')}`;
const WEBHOOK_ID = 'msg_1';
const TIMESTAMP_SECONDS = 1_760_000_000;
const RAW_BODY = '{"topic":"call.completed","data":{"id":"call-1"}}';

const sign = ({
  key = SIGNING_KEY,
  timestamp = String(TIMESTAMP_SECONDS),
}: {
  key?: Buffer;
  timestamp?: string;
} = {}) =>
  `v1,${createHmac('sha256', key)
    .update(`${WEBHOOK_ID}.${timestamp}.${RAW_BODY}`)
    .digest('base64')}`;

const verify = ({
  signingSecret = SIGNING_SECRET,
  timestamp = String(TIMESTAMP_SECONDS),
  signature = sign({ timestamp }),
  receivedAt = TIMESTAMP_SECONDS * 1000,
}: {
  signingSecret?: string;
  timestamp?: string;
  signature?: string;
  receivedAt?: number;
} = {}) =>
  verifyStandardWebhookSignature({
    signingSecret,
    webhookId: WEBHOOK_ID,
    timestamp,
    signature,
    rawBody: RAW_BODY,
    receivedAt,
  });

describe('verifyStandardWebhookSignature', () => {
  it('should accept a signature made with the signing secret', () => {
    expect(verify()).toBe(true);
  });

  it('should reject a signature made with another secret', () => {
    expect(
      verify({ signature: sign({ key: Buffer.from('another-key') }) }),
    ).toBe(false);
  });

  it('should reject a body that differs from the signed one', () => {
    expect(
      verifyStandardWebhookSignature({
        signingSecret: SIGNING_SECRET,
        webhookId: WEBHOOK_ID,
        timestamp: String(TIMESTAMP_SECONDS),
        signature: sign(),
        rawBody: `${RAW_BODY} `,
        receivedAt: TIMESTAMP_SECONDS * 1000,
      }),
    ).toBe(false);
  });

  it.each([
    { name: 'five minutes early', offsetSeconds: -300, isAccepted: true },
    { name: 'five minutes late', offsetSeconds: 300, isAccepted: true },
    {
      name: 'more than five minutes early',
      offsetSeconds: -301,
      isAccepted: false,
    },
    {
      name: 'more than five minutes late',
      offsetSeconds: 301,
      isAccepted: false,
    },
  ])(
    'should judge a delivery received $name',
    ({ offsetSeconds, isAccepted }) => {
      expect(
        verify({ receivedAt: (TIMESTAMP_SECONDS + offsetSeconds) * 1000 }),
      ).toBe(isAccepted);
    },
  );

  it('should require the whsec_ prefix on the signing secret', () => {
    expect(verify({ signingSecret: SIGNING_KEY.toString('base64') })).toBe(
      false,
    );
  });

  it('should reject a signing secret with nothing after the prefix', () => {
    expect(verify({ signingSecret: 'whsec_' })).toBe(false);
  });

  it('should accept a header listing several signatures when one matches', () => {
    expect(
      verify({
        signature: `v1,${Buffer.from('stale').toString('base64')} ${sign()}`,
      }),
    ).toBe(true);
  });

  it('should reject a header listing several signatures when none matches', () => {
    expect(
      verify({
        signature: `v1,${Buffer.from('stale').toString('base64')} ${sign({ key: Buffer.from('another-key') })}`,
      }),
    ).toBe(false);
  });

  it.each([
    { name: 'an empty header', signature: '' },
    { name: 'a signature without its version', signature: sign().slice(3) },
    { name: 'an unknown version', signature: `v2,${sign().slice(3)}` },
    { name: 'a truncated signature', signature: sign().slice(0, -8) },
    { name: 'a signature that is not base64', signature: 'v1,@@@@' },
  ])('should reject $name', ({ signature }) => {
    expect(verify({ signature })).toBe(false);
  });

  it.each([
    {
      name: 'a timestamp in milliseconds',
      timestamp: String(TIMESTAMP_SECONDS * 1000),
    },
    { name: 'a timestamp that is not a number', timestamp: 'yesterday' },
    { name: 'a negative timestamp', timestamp: `-${TIMESTAMP_SECONDS}` },
    { name: 'an empty timestamp', timestamp: '' },
  ])('should reject $name', ({ timestamp }) => {
    expect(verify({ timestamp })).toBe(false);
  });

  it('should reject a receive time that is not a number', () => {
    expect(verify({ receivedAt: Number.NaN })).toBe(false);
  });
});
