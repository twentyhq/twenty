import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataOptionMock } from 'src/engine/metadata-modules/flat-field-metadata-option/__mocks__/get-flat-field-metadata-option.mock';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { fromFlatFieldMetadataToTranslatedFieldMetadataDto } from 'src/engine/metadata-modules/flat-field-metadata/utils/from-flat-field-metadata-to-translated-field-metadata-dto.util';
import { type EffectiveEntityI18nContext } from 'src/engine/metadata-modules/overrides/types/effective-entity-i18n-context.type';

const i18nContext: EffectiveEntityI18nContext = {
  locale: undefined,
  i18nInstance: { _: (messageId) => messageId },
  isStandardApp: false,
  workspaceCustomApplicationUniversalIdentifier: 'custom-application',
  ownerApplicationUniversalIdentifier: undefined,
};

describe('fromFlatFieldMetadataToTranslatedFieldMetadataDto', () => {
  it('builds the DTO with options resolved from the option rows', () => {
    const flatFieldMetadata = getFlatFieldMetadataMock({
      universalIdentifier: 'stage-field',
      objectMetadataId: 'object-id',
      type: FieldMetadataType.SELECT,
      label: 'Stage',
      fieldMetadataOptionUniversalIdentifiers: ['option-new', 'option-won'],
    });

    const fieldMetadataDto = fromFlatFieldMetadataToTranslatedFieldMetadataDto({
      flatFieldMetadata,
      flatFieldMetadataOptionMaps: {
        byUniversalIdentifier: {
          'option-new': getFlatFieldMetadataOptionMock({
            universalIdentifier: 'option-new',
            value: 'NEW',
            position: 0,
            applicationId: flatFieldMetadata.applicationId,
          }),
          'option-won': getFlatFieldMetadataOptionMock({
            universalIdentifier: 'option-won',
            value: 'WON',
            position: 1,
            applicationId: flatFieldMetadata.applicationId,
          }),
        },
      },
      i18nContext,
    });

    expect(fieldMetadataDto.id).toBe(flatFieldMetadata.id);
    expect(fieldMetadataDto.label).toBe('Stage');
    expect(fieldMetadataDto.options?.map(({ value }) => value)).toEqual([
      'NEW',
      'WON',
    ]);
  });
});
