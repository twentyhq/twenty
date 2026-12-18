import { createWebhookInput } from '@/settings/developers/utils/createWebhookInput';

describe('createWebhookInput', () => {
  it('should send every value of the form, trimmed and without duplicate or empty operations', () => {
    expect(
      createWebhookInput({
        targetUrl: '  https://test.com/webhook  ',
        description: 'Test webhook',
        operations: [
          { object: 'person', action: 'created' },
          { object: 'person', action: 'created' },
          { object: 'company', action: 'updated' },
          { object: null, action: 'test' },
        ],
        secret: 'test-secret',
        roleId: 'role-id',
      }),
    ).toEqual({
      targetUrl: 'https://test.com/webhook',
      operations: ['person.created', 'company.updated'],
      description: 'Test webhook',
      secret: 'test-secret',
      roleId: 'role-id',
    });
  });
});
