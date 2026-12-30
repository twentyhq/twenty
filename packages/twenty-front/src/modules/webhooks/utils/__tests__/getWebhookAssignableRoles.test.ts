import { getWebhookAssignableRoles } from '@/webhooks/utils/getWebhookAssignableRoles';

const buildRole = (label: string, canBeAssignedToApiKeys: boolean) => ({
  __typename: 'Role' as const,
  id: label,
  label,
  icon: null,
  canBeAssignedToApiKeys,
});

describe('getWebhookAssignableRoles', () => {
  it('keeps the assignable roles, by label', () => {
    expect(
      getWebhookAssignableRoles([
        buildRole('Member', true),
        buildRole('Guest', false),
        buildRole('Admin', true),
      ]).map(({ label }) => label),
    ).toEqual(['Admin', 'Member']);
  });
});
