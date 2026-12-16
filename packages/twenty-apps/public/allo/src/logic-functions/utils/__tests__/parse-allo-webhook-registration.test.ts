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
    { name: 'nothing stored', storedValue: null },
    { name: 'a string', storedValue: 'ep_1' },
    {
      name: 'an array',
      storedValue: [{ webhookId: 'ep_1', signingSecret: 'whsec_1' }],
    },
    { name: 'a missing secret', storedValue: { webhookId: 'ep_1' } },
    {
      name: 'an empty secret',
      storedValue: { webhookId: 'ep_1', signingSecret: '' },
    },
    {
      name: 'a numeric webhook id',
      storedValue: { webhookId: 1, signingSecret: 'whsec_1' },
    },
  ])('should treat $name as no registration', ({ storedValue }) => {
    expect(parseAlloWebhookRegistration(storedValue)).toBeNull();
  });
});
