import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCoreWebhookPermissions = () => {
  const hasWebhooksPermission = useHasPermissionFlag(
    PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  );
  const hasRolesPermission = useHasPermissionFlag(PermissionFlagType.ROLES);

  return {
    canRead: hasWebhooksPermission,
    canDelete: hasWebhooksPermission,
    // Saving a webhook assigns it a role
    canWrite: hasWebhooksPermission && hasRolesPermission,
  };
};
