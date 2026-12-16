import { isDefined } from 'twenty-shared/utils';

import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

// The workspace sees its overrides, so its hierarchy is checked on them. An
// application only answers for the hierarchy it declares
export const getViewFilterGroupMapsToValidateAgainst = ({
  flatEntityMaps,
  buildOptions,
}: {
  flatEntityMaps: MetadataUniversalFlatEntityMaps<'viewFilterGroup'>;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'applicationUniversalIdentifier'
    | 'workspaceCustomApplicationUniversalIdentifier'
  >;
}): MetadataUniversalFlatEntityMaps<'viewFilterGroup'> => {
  if (
    buildOptions.applicationUniversalIdentifier !==
    buildOptions.workspaceCustomApplicationUniversalIdentifier
  ) {
    return flatEntityMaps;
  }

  return {
    ...flatEntityMaps,
    byUniversalIdentifier: Object.fromEntries(
      Object.values(flatEntityMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map((universalFlatEntity) =>
          resolveEffectiveUniversalFlatEntity({
            metadataName: 'viewFilterGroup',
            universalFlatEntity,
          }),
        )
        .filter(({ isActive }) => isActive)
        .map((universalFlatEntity) => [
          universalFlatEntity.universalIdentifier,
          universalFlatEntity,
        ]),
    ),
  };
};
