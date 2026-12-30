import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCoreWebhookPermissions = () => {
  const canRead = useHasPermissionFlag(PermissionFlagType.WEBHOOK_READ);
  const hasCreatePermission = useHasPermissionFlag(
    PermissionFlagType.WEBHOOK_CREATE,
  );
  const hasUpdatePermission = useHasPermissionFlag(
    PermissionFlagType.WEBHOOK_UPDATE,
  );
  const canDelete = useHasPermissionFlag(PermissionFlagType.WEBHOOK_DELETE);
  const hasRolesPermission = useHasPermissionFlag(PermissionFlagType.ROLES);

  return {
    canRead,
    // Saving a webhook assigns it a role
    canCreate: hasCreatePermission && hasRolesPermission,
    canUpdate: hasUpdatePermission && hasRolesPermission,
    canDelete,
  };
};
