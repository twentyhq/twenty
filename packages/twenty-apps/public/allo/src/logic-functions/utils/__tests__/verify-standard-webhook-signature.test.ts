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
    ['five minutes early', -300, true],
    ['five minutes late', 300, true],
    ['more than five minutes early', -301, false],
    ['more than five minutes late', 301, false],
  ])(
    'should judge a delivery received %s',
    (_label, offsetSeconds, isAccepted) => {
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
    ['an empty header', ''],
    ['a signature without its version', sign().slice(3)],
    ['an unknown version', `v2,${sign().slice(3)}`],
    ['a truncated signature', sign().slice(0, -8)],
    ['a signature that is not base64', 'v1,@@@@'],
  ])('should reject %s', (_label, signature) => {
    expect(verify({ signature })).toBe(false);
  });

  it.each([
    ['a timestamp in milliseconds', String(TIMESTAMP_SECONDS * 1000)],
    ['a timestamp that is not a number', 'yesterday'],
    ['a negative timestamp', `-${TIMESTAMP_SECONDS}`],
    ['an empty timestamp', ''],
  ])('should reject %s', (_label, timestamp) => {
    expect(verify({ timestamp })).toBe(false);
  });

  it('should reject a receive time that is not a number', () => {
    expect(verify({ receivedAt: Number.NaN })).toBe(false);
  });
});
