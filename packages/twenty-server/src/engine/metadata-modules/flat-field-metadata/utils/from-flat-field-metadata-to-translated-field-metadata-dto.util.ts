import { type FieldMetadataDTO } from 'src/engine/metadata-modules/field-metadata/dtos/field-metadata.dto';
import {
  type FlatFieldMetadataOptionMapsForOptions,
  resolveFlatFieldMetadataOptions,
} from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { fromFlatFieldMetadataToFieldMetadataDto } from 'src/engine/metadata-modules/flat-field-metadata/utils/from-flat-field-metadata-to-field-metadata-dto.util';
import { type EffectiveEntityI18nContext } from 'src/engine/metadata-modules/overrides/types/effective-entity-i18n-context.type';
import { resolveEffectiveTranslatedFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-translated-flat-entity.util';

export const fromFlatFieldMetadataToTranslatedFieldMetadataDto = ({
  flatFieldMetadata,
  flatFieldMetadataOptionMaps,
  i18nContext,
}: {
  flatFieldMetadata: FlatFieldMetadata;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMapsForOptions;
  i18nContext: EffectiveEntityI18nContext;
}): FieldMetadataDTO =>
  fromFlatFieldMetadataToFieldMetadataDto({
    ...resolveEffectiveTranslatedFlatEntity({
      metadataName: 'fieldMetadata',
      flatEntity: flatFieldMetadata,
      i18nContext,
    }),
    options: resolveFlatFieldMetadataOptions({
      flatFieldMetadata,
      flatFieldMetadataOptionMaps,
    }),
  });
