import { type AllMetadataName } from 'twenty-shared/metadata';

import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

export const resolveActiveFlatEntities = <
  TFlatEntity extends {
    isActive: boolean;
    applicationUniversalIdentifier: string;
    overrides?: unknown;
  },
>({
  metadataName,
  flatEntities,
}: {
  metadataName: AllMetadataName;
  flatEntities: TFlatEntity[];
}): TFlatEntity[] =>
  flatEntities
    .filter((flatEntity) => isFlatEntityActive({ metadataName, flatEntity }))
    .map((flatEntity) =>
      resolveEffectiveFlatEntity({ metadataName, flatEntity }),
    );
