import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';

export const findViewChildren = <
  TFlatEntity extends { viewId: string; isActive: boolean },
>({
  metadataName,
  flatEntityMaps,
  viewId,
}: {
  metadataName: AllMetadataName;
  flatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
  };
  viewId: string;
}): TFlatEntity[] =>
  Object.values(flatEntityMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (flatEntity) =>
        flatEntity.viewId === viewId &&
        isFlatEntityActive({ metadataName, flatEntity }),
    );
