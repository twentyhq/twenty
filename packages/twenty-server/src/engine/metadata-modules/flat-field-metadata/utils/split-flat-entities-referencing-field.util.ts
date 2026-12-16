import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { omitOverridesReferencingField } from 'src/engine/metadata-modules/overrides/utils/omit-overrides-referencing-field.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

type OverridableFlatEntity = SyncableFlatEntity & {
  applicationUniversalIdentifier: string;
  isActive: boolean;
  overrides: AuthoredOverrides<object> | null;
  universalOverrides: AuthoredOverrides<object> | null;
};

// An override on the field goes away and the owner's value applies again. Once
// that is done, an element still using the field has to go
export const splitFlatEntitiesReferencingField = <
  TFlatEntity extends OverridableFlatEntity,
  TProperty extends keyof TFlatEntity,
>({
  metadataName,
  flatEntityMaps,
  property,
  flatFieldMetadata,
}: {
  metadataName: 'viewFilter' | 'viewSort';
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
  property: TProperty;
  flatFieldMetadata: { id: string; universalIdentifier: string };
}): {
  flatEntitiesToDelete: TFlatEntity[];
  flatEntitiesToUpdate: TFlatEntity[];
} => {
  const flatEntitiesToDelete: TFlatEntity[] = [];
  const flatEntitiesToUpdate: TFlatEntity[] = [];

  for (const flatEntity of Object.values(
    flatEntityMaps.byUniversalIdentifier,
  )) {
    if (
      !isDefined(flatEntity) ||
      !isFlatEntityActive({ metadataName, flatEntity })
    ) {
      continue;
    }

    const effectiveFlatEntity = resolveEffectiveFlatEntity({
      metadataName,
      flatEntity,
    });

    if (effectiveFlatEntity[property] !== flatFieldMetadata.id) {
      continue;
    }

    if (flatEntity[property] === flatFieldMetadata.id) {
      flatEntitiesToDelete.push(flatEntity);
    } else {
      flatEntitiesToUpdate.push(
        omitOverridesReferencingField({
          metadataName,
          flatEntity,
          flatFieldMetadata,
        }),
      );
    }
  }

  return { flatEntitiesToDelete, flatEntitiesToUpdate };
};
