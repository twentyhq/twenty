import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export const isApplicationAuthorizedToFlatRole = ({
  flatRole,
  applicationId,
  flatRoleApplicationMaps,
}: {
  flatRole: Pick<FlatRole, 'canAccessAllApplications' | 'roleApplicationIds'>;
  applicationId: string;
  flatRoleApplicationMaps: FlatRoleApplicationMaps;
}): boolean =>
  flatRole.canAccessAllApplications ||
  findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatRole.roleApplicationIds,
    flatEntityMaps: flatRoleApplicationMaps,
  }).some(
    ({ authorizedApplicationId }) => authorizedApplicationId === applicationId,
  );
