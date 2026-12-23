import { type ApplicationPermissionGrant } from 'twenty-shared/application';

import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export type ApplicationGrants = Pick<FlatRole, 'canAccessAllApplications'> & {
  applicationPermissions: Required<ApplicationPermissionGrant>[];
};
