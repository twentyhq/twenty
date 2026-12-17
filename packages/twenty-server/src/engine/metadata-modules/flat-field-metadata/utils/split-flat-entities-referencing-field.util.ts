import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { omitOverridesReferencingField } from 'src/engine/metadata-modules/overrides/utils/omit-overrides-referencing-field.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

type OverridableFlatEntity = SyncableFlatEntity & {
  fieldMetadataId: string;
  relationTargetFieldMetadataId: string | null;
  applicationUniversalIdentifier: string;
  isActive: boolean;
  overrides: AuthoredOverrides<object> | null;
  universalOverrides: AuthoredOverrides<object> | null;
};

export const splitFlatEntitiesReferencingField = <
  TFlatEntity extends OverridableFlatEntity,
>({
  metadataName,
  flatEntityMaps,
  flatFieldMetadataMaps,
  properties,
  flatFieldMetadata,
}: {
  metadataName: 'viewFilter' | 'viewSort';
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  properties: ('fieldMetadataId' | 'relationTargetFieldMetadataId')[];
  flatFieldMetadata: { id: string; universalIdentifier: string };
}): {
  flatEntitiesToDelete: TFlatEntity[];
  flatEntitiesToUpdate: TFlatEntity[];
} => {
  const getReferencedFieldMetadataIds = (flatEntity: TFlatEntity): string[] => {
    const effectiveFlatEntity = resolveEffectiveFlatEntity({
      metadataName,
      flatEntity,
    });

    return properties
      .map((property) => effectiveFlatEntity[property])
      .filter(isDefined);
  };

  const flatEntitiesToDelete: TFlatEntity[] = [];
  const flatEntitiesToUpdate: TFlatEntity[] = [];

  for (const flatEntity of Object.values(
    flatEntityMaps.byUniversalIdentifier,
  )) {
    if (
      !isDefined(flatEntity) ||
      !isFlatEntityActive({ metadataName, flatEntity }) ||
      !getReferencedFieldMetadataIds(flatEntity).includes(flatFieldMetadata.id)
    ) {
      continue;
    }

    const flatEntityWithoutOverride = omitOverridesReferencingField({
      metadataName,
      flatEntity,
      flatFieldMetadata,
    });
    const isEveryReferencedFieldActive = getReferencedFieldMetadataIds(
      flatEntityWithoutOverride,
    ).every(
      (fieldMetadataId) =>
        fieldMetadataId !== flatFieldMetadata.id &&
        isDefined(
          findActiveFlatEntityById({
            metadataName: 'fieldMetadata',
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          }),
        ),
    );

    if (isEveryReferencedFieldActive) {
      flatEntitiesToUpdate.push(flatEntityWithoutOverride);
    } else {
      flatEntitiesToDelete.push(flatEntity);
    }
  }

  return { flatEntitiesToDelete, flatEntitiesToUpdate };
};
