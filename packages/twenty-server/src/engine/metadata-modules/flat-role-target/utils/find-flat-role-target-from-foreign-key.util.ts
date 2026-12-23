import { isDefined } from 'twenty-shared/utils';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';

type FindAllFlatRoleTargetOfArgs = {
  targetMetadataForeignKey: keyof RoleIdsByTarget;
  targetId: string;
} & Pick<AllFlatEntityMaps, 'flatRoleTargetMaps'>;
export const findFlatRoleTargetFromForeignKey = ({
  flatRoleTargetMaps,
  targetMetadataForeignKey,
  targetId,
}: FindAllFlatRoleTargetOfArgs): FlatRoleTarget | undefined => {
  const allRoleTargets = Object.values(
    flatRoleTargetMaps.byUniversalIdentifier,
  ).filter(isDefined);

  return allRoleTargets.find(
    (roleTarget) =>
      roleTarget[targetMetadataForeignKey] === targetId &&
      !roleTarget.isSystemSideEffect,
  );
};
