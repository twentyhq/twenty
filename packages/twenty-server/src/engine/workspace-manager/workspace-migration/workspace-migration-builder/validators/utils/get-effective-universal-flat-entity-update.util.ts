import fastDeepEqual from 'fast-deep-equal';
import { isDefined } from 'twenty-shared/utils';

import { ALL_OVERRIDABLE_UNIVERSAL_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/all-overridable-universal-properties-by-metadata-name.constant';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type UniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-update.type';

type OverridableViewChildMetadataName =
  | 'viewFilter'
  | 'viewFilterGroup'
  | 'viewSort';

// Returns nothing when overrides are untouched, as in an application sync:
// existing overrides may reference entities the syncing application cannot see
export const getEffectiveUniversalFlatEntityUpdate = <
  TMetadataName extends OverridableViewChildMetadataName,
>({
  metadataName,
  existingUniversalFlatEntity,
  flatEntityUpdate,
}: {
  metadataName: TMetadataName;
  existingUniversalFlatEntity: MetadataUniversalFlatEntity<TMetadataName>;
  flatEntityUpdate: UniversalFlatEntityUpdate<TMetadataName>;
}):
  | {
      effectiveUniversalFlatEntity: MetadataUniversalFlatEntity<TMetadataName>;
      changedProperties: string[];
    }
  | undefined => {
  if (!('universalOverrides' in flatEntityUpdate)) {
    return undefined;
  }

  const previous: Record<string, unknown> = resolveEffectiveUniversalFlatEntity(
    { metadataName, universalFlatEntity: existingUniversalFlatEntity },
  );
  const effectiveUniversalFlatEntity = resolveEffectiveUniversalFlatEntity({
    metadataName,
    universalFlatEntity: {
      ...existingUniversalFlatEntity,
      ...flatEntityUpdate,
    },
  });
  const next: Record<string, unknown> = effectiveUniversalFlatEntity;

  const changedProperties =
    ALL_OVERRIDABLE_UNIVERSAL_PROPERTIES_BY_METADATA_NAME[metadataName].filter(
      (property) => !fastDeepEqual(previous[property], next[property]),
    );

  return isDefined(changedProperties[0]) &&
    effectiveUniversalFlatEntity.isActive
    ? { effectiveUniversalFlatEntity, changedProperties }
    : undefined;
};
