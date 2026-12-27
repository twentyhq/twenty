import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPermissionFlagMaps } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag-maps.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type RolePermissionFlagDTO } from 'src/engine/metadata-modules/role-permission-flag/dtos/role-permission-flag.dto';
import { fromFlatRolePermissionFlagToRolePermissionFlagDto } from 'src/engine/metadata-modules/role-permission-flag/utils/from-flat-role-permission-flag-to-role-permission-flag-dto.util';

export const getRolePermissionFlagDtos = ({
  flatRole,
  flatRolePermissionFlagMaps,
  flatPermissionFlagMaps,
}: {
  flatRole: Pick<FlatRole, 'rolePermissionFlagIds'>;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatPermissionFlagMaps: FlatPermissionFlagMaps;
}): RolePermissionFlagDTO[] =>
  findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatRole.rolePermissionFlagIds,
    flatEntityMaps: flatRolePermissionFlagMaps,
  }).map((flatRolePermissionFlag) =>
    fromFlatRolePermissionFlagToRolePermissionFlagDto(
      flatRolePermissionFlag,
      flatPermissionFlagMaps,
    ),
  );
