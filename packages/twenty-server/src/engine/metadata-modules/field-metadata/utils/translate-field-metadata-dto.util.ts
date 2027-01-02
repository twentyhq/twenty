import { type FieldMetadataDTO } from 'src/engine/metadata-modules/field-metadata/dtos/field-metadata.dto';
import { type EffectiveEntityI18nContext } from 'src/engine/metadata-modules/overrides/types/effective-entity-i18n-context.type';
import { resolveEffectiveTranslatedFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-translated-flat-entity.util';

export const translateFieldMetadataDto = (
  fieldMetadataDto: FieldMetadataDTO,
  i18nContext: EffectiveEntityI18nContext,
): FieldMetadataDTO => {
  const { label, description, icon } = resolveEffectiveTranslatedFlatEntity({
    metadataName: 'fieldMetadata',
    flatEntity: {
      ...fieldMetadataDto,
      applicationUniversalIdentifier:
        i18nContext.ownerApplicationUniversalIdentifier,
    },
    i18nContext,
  });

  return { ...fieldMetadataDto, label, description, icon: icon ?? '' };
};
