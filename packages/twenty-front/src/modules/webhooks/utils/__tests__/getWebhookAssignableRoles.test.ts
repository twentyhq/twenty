import { getWebhookAssignableRoles } from '@/webhooks/utils/getWebhookAssignableRoles';

const buildRole = ({
  label,
  canBeAssignedToApiKeys,
}: {
  label: string;
  canBeAssignedToApiKeys: boolean;
}) => ({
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
        buildRole({ label: 'Member', canBeAssignedToApiKeys: true }),
        buildRole({ label: 'Guest', canBeAssignedToApiKeys: false }),
        buildRole({ label: 'Admin', canBeAssignedToApiKeys: true }),
      ]).map(({ label }) => label),
    ).toEqual(['Admin', 'Member']);
  });
});
