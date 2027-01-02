import {
  type DisableableObjectPermissionAction,
  getObjectPermissionUniversalIdentifier,
} from 'twenty-shared/application';
import { v7 } from 'uuid';

import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

export type ObjectPermissionGrants = Pick<
  UniversalFlatObjectPermission,
  DisableableObjectPermissionAction
>;

export const buildUniversalFlatObjectPermission = ({
  applicationUniversalIdentifier,
  roleUniversalIdentifier,
  objectMetadataUniversalIdentifier,
  grants,
  now,
}: Pick<
  UniversalFlatObjectPermission,
  | 'applicationUniversalIdentifier'
  | 'roleUniversalIdentifier'
  | 'objectMetadataUniversalIdentifier'
> & {
  grants: ObjectPermissionGrants;
  now: string;
}): UniversalFlatObjectPermission & { id: string } => ({
  id: v7(),
  universalIdentifier: getObjectPermissionUniversalIdentifier({
    applicationUniversalIdentifier,
    roleUniversalIdentifier,
    objectUniversalIdentifier: objectMetadataUniversalIdentifier,
  }),
  applicationUniversalIdentifier,
  roleUniversalIdentifier,
  objectMetadataUniversalIdentifier,
  ...grants,
  createdAt: now,
  updatedAt: now,
});
