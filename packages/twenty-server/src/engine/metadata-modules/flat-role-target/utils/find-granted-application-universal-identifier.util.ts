import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';

export const findGrantedApplicationUniversalIdentifier = ({
  flatRole,
  flatRoleTargetMaps,
}: {
  flatRole: Pick<UniversalFlatRole, 'roleTargetUniversalIdentifiers'>;
  flatRoleTargetMaps: UniversalFlatEntityMaps<UniversalFlatRoleTarget>;
}): string | undefined =>
  flatRole.roleTargetUniversalIdentifiers
    .map(
      (universalIdentifier) =>
        flatRoleTargetMaps.byUniversalIdentifier[universalIdentifier]
          ?.targetApplicationUniversalIdentifier,
    )
    .find(isDefined);
