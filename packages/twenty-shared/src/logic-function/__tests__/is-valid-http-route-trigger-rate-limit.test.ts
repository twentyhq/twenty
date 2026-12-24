import { isValidHttpRouteTriggerRateLimit } from '@/logic-function/is-valid-http-route-trigger-rate-limit';

describe('isValidHttpRouteTriggerRateLimit', () => {
  it.each([
    { limit: 1, windowSeconds: 1 },
    { limit: 30, windowSeconds: 60 },
    { limit: 1000, windowSeconds: 60 * 60 },
  ])('accepts %j', (rateLimit) => {
    expect(isValidHttpRouteTriggerRateLimit(rateLimit)).toBe(true);
  });

  it.each([
    undefined,
    null,
    30,
    { limit: 30 },
    { windowSeconds: 60 },
    { limit: 0, windowSeconds: 60 },
    { limit: 1.5, windowSeconds: 60 },
    { limit: '30', windowSeconds: 60 },
    { limit: 30, windowSeconds: 0 },
    { limit: 30, windowSeconds: 60 * 60 + 1 },
  ])('rejects %j', (rateLimit) => {
    expect(isValidHttpRouteTriggerRateLimit(rateLimit)).toBe(false);
  });
});
