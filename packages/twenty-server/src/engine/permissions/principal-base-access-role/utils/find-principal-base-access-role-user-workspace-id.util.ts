import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export const findPrincipalBaseAccessRoleUserWorkspaceId = ({
  flatRole,
  flatRoleTargetMaps,
}: {
  flatRole: Pick<FlatRole, 'roleTargetIds'>;
  flatRoleTargetMaps: FlatRoleTargetMaps;
}): string | undefined =>
  findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatRole.roleTargetIds,
    flatEntityMaps: flatRoleTargetMaps,
  })[0]?.userWorkspaceId ?? undefined;
