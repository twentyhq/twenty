import { type GetWebhookRolesQuery } from '~/generated-metadata/graphql';

export const getWebhookAssignableRoles = (
  roles: GetWebhookRolesQuery['getRoles'],
) =>
  roles
    .filter(({ canBeAssignedToApiKeys }) => canBeAssignedToApiKeys)
    .toSorted((roleA, roleB) => roleA.label.localeCompare(roleB.label));
