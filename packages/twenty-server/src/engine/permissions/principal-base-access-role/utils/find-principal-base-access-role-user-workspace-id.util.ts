import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';

export const findPrincipalBaseAccessRoleUserWorkspaceId = ({
  roleId,
  flatRoleTargetMaps,
}: {
  roleId: string;
  flatRoleTargetMaps: Pick<FlatRoleTargetMaps, 'byUniversalIdentifier'>;
}): string | undefined =>
  Object.values(flatRoleTargetMaps.byUniversalIdentifier).find(
    (flatRoleTarget) => flatRoleTarget?.roleId === roleId,
  )?.userWorkspaceId ?? undefined;
