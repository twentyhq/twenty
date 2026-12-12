import { isIframeMediaPermissionCovered } from '@/media-access/utils/isIframeMediaPermissionCovered';
import { type IframeMediaPermission } from 'twenty-shared/types';
import {
  intersectIframeMediaPermissions,
  isDefined,
} from 'twenty-shared/utils';

export const getDelegatedIframeMediaPermission = ({
  activatedPermission,
  grantedPermission,
  permission,
}: {
  activatedPermission: IframeMediaPermission | null;
  grantedPermission: IframeMediaPermission | null;
  permission: IframeMediaPermission | null;
}): IframeMediaPermission | null => {
  if (
    !isDefined(activatedPermission) ||
    !isDefined(permission) ||
    !isIframeMediaPermissionCovered({
      permission: activatedPermission,
      coveringPermission: grantedPermission,
    })
  ) {
    return null;
  }

  return (
    intersectIframeMediaPermissions({
      permissions: [activatedPermission],
      allowedPermissions: [permission],
    })[0] ?? null
  );
};
