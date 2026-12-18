import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type ApplicationPermission } from 'src/engine/permissions/role/types/application-permission.type';

export const findFlatRoleApplicationPermission = ({
  flatRole,
  applicationUniversalIdentifier,
  flatRoleApplicationMaps,
}: {
  flatRole: Pick<FlatRole, 'roleApplicationIds'>;
  applicationUniversalIdentifier: string;
  flatRoleApplicationMaps: FlatRoleApplicationMaps;
}): ApplicationPermission | undefined =>
  findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatRole.roleApplicationIds,
    flatEntityMaps: flatRoleApplicationMaps,
  }).find(
    ({ authorizedApplicationUniversalIdentifier }) =>
      authorizedApplicationUniversalIdentifier ===
      applicationUniversalIdentifier,
  );
