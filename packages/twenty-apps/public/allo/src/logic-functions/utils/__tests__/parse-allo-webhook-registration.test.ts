import { describe, expect, it } from 'vitest';

import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';

describe('parseAlloWebhookRegistration', () => {
  it('should read a stored registration', () => {
    expect(
      parseAlloWebhookRegistration({
        webhookId: 'ep_1',
        signingSecret: 'whsec_1',
      }),
    ).toEqual({ webhookId: 'ep_1', signingSecret: 'whsec_1' });
  });

  it('should drop fields it does not know', () => {
    expect(
      parseAlloWebhookRegistration({
        webhookId: 'ep_1',
        signingSecret: 'whsec_1',
        isActive: true,
      }),
    ).toEqual({ webhookId: 'ep_1', signingSecret: 'whsec_1' });
  });

  it.each([
    ['nothing stored', null],
    ['a string', 'ep_1'],
    ['an array', [{ webhookId: 'ep_1', signingSecret: 'whsec_1' }]],
    ['a missing secret', { webhookId: 'ep_1' }],
    ['an empty secret', { webhookId: 'ep_1', signingSecret: '' }],
    ['a numeric webhook id', { webhookId: 1, signingSecret: 'whsec_1' }],
  ])('should treat %s as no registration', (_label, storedValue) => {
    expect(parseAlloWebhookRegistration(storedValue)).toBeNull();
  });
});
