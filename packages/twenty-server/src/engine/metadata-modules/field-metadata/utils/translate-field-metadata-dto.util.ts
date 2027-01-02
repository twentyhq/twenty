import { type FieldMetadataDTO } from 'src/engine/metadata-modules/field-metadata/dtos/field-metadata.dto';
import { type EffectiveEntityI18nContext } from 'src/engine/metadata-modules/overrides/types/effective-entity-i18n-context.type';
import { resolveEffectiveTranslatedFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-translated-flat-entity.util';

export const translateFieldMetadataDto = <
  TFieldMetadataDto extends Pick<
    FieldMetadataDTO,
    'label' | 'description' | 'icon' | 'overrides'
  >,
>({
  fieldMetadataDto,
  i18nContext,
}: {
  fieldMetadataDto: TFieldMetadataDto;
  i18nContext: EffectiveEntityI18nContext;
}): TFieldMetadataDto => {
  const { label, description, icon } = resolveEffectiveTranslatedFlatEntity({
    metadataName: 'fieldMetadata',
    flatEntity: {
      label: fieldMetadataDto.label,
      description: fieldMetadataDto.description,
      icon: fieldMetadataDto.icon,
      overrides: fieldMetadataDto.overrides,
      applicationUniversalIdentifier:
        i18nContext.ownerApplicationUniversalIdentifier,
    },
    i18nContext,
  });

  return { ...fieldMetadataDto, label, description, icon: icon ?? '' };
};
