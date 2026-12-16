import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { omitOverridesWithMissingRelations } from 'src/engine/metadata-modules/overrides/utils/omit-overrides-with-missing-relations.util';

export const omitOverridesReferencingField = <
  TFlatEntity extends {
    overrides: AuthoredOverrides<object> | null;
    universalOverrides: AuthoredOverrides<object> | null;
  },
>({
  metadataName,
  flatEntity,
  flatFieldMetadata,
}: {
  metadataName: AllMetadataName;
  flatEntity: TFlatEntity;
  flatFieldMetadata: { id: string; universalIdentifier: string };
}): TFlatEntity => ({
  ...flatEntity,
  overrides: isDefined(flatEntity.overrides)
    ? omitOverridesWithMissingRelations({
        metadataName,
        overrides: flatEntity.overrides,
        relationKey: 'foreignKey',
        resolveIdentifier: ({ identifier }) =>
          identifier === flatFieldMetadata.id ? undefined : identifier,
      })
    : null,
  universalOverrides: isDefined(flatEntity.universalOverrides)
    ? omitOverridesWithMissingRelations({
        metadataName,
        overrides: flatEntity.universalOverrides,
        relationKey: 'universalForeignKey',
        resolveIdentifier: ({ identifier }) =>
          identifier === flatFieldMetadata.universalIdentifier
            ? undefined
            : identifier,
      })
    : null,
});
