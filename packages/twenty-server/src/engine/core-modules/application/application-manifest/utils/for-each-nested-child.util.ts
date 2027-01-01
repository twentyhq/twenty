import {
  type createChildDecider,
  type FlatChild,
} from 'src/engine/core-modules/application/application-manifest/utils/create-child-decider.util';
import { type ChildMetadataName } from 'src/engine/core-modules/application/application-manifest/types/export-classification.type';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const forEachNestedChild = <
  TParentedFlatChild extends FlatChild,
  TFlatEntity extends SyncableFlatEntity & TParentedFlatChild,
>({
  decideChild,
  metadataName,
  flatEntityMaps,
  isEngineDerived,
  getUnsupportedReason,
  onNested,
}: {
  decideChild: ReturnType<typeof createChildDecider<TParentedFlatChild>>;
  metadataName: ChildMetadataName;
  flatEntityMaps: UniversalFlatEntityMaps<TFlatEntity>;
  isEngineDerived?: (flatEntity: TFlatEntity) => boolean;
  getUnsupportedReason?: (flatEntity: TFlatEntity) => string | undefined;
  onNested: (flatEntity: TFlatEntity) => void;
}) => {
  for (const flatEntity of sortFlatEntitiesByUniversalIdentifier(
    flatEntityMaps,
  )) {
    const decision = decideChild({
      metadataName,
      flatEntity,
      isEngineDerived: isEngineDerived?.(flatEntity),
      unsupportedReason: getUnsupportedReason?.(flatEntity),
    });

    if (decision === 'nested') {
      onNested(flatEntity);
    }
  }
};
