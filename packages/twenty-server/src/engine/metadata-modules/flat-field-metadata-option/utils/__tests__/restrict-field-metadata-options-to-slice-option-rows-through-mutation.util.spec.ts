import { FieldMetadataType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataOptionMock } from 'src/engine/metadata-modules/flat-field-metadata-option/__mocks__/get-flat-field-metadata-option.mock';
import { type FlatFieldMetadataOption } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option.type';
import { restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/restrict-field-metadata-options-to-slice-option-rows-through-mutation.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

const STAGE_FIELD_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000001';
const PRIORITY_FIELD_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000002';

const buildFlatFieldMetadataMaps = () => {
  const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> =
    createEmptyFlatEntityMaps();

  for (const universalIdentifier of [
    STAGE_FIELD_UNIVERSAL_IDENTIFIER,
    PRIORITY_FIELD_UNIVERSAL_IDENTIFIER,
  ]) {
    flatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier] =
      getFlatFieldMetadataMock({
        universalIdentifier,
        objectMetadataId: '20202020-0000-4000-8000-000000000010',
        type: FieldMetadataType.SELECT,
        options: [],
      });
  }

  return flatFieldMetadataMaps;
};

const buildFlatFieldMetadataOptionMaps = (
  optionRows: { fieldUniversalIdentifier: string; position: number }[],
) => {
  const flatFieldMetadataOptionMaps: FlatEntityMaps<FlatFieldMetadataOption> =
    createEmptyFlatEntityMaps();

  optionRows.forEach(({ fieldUniversalIdentifier, position }, index) => {
    const universalIdentifier = `${fieldUniversalIdentifier}-option-${index}`;

    flatFieldMetadataOptionMaps.byUniversalIdentifier[universalIdentifier] =
      getFlatFieldMetadataOptionMock({
        universalIdentifier,
        value: `VALUE_${index}`,
        position,
        fieldMetadataUniversalIdentifier: fieldUniversalIdentifier,
      });
  });

  return flatFieldMetadataOptionMaps;
};

describe('restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation', () => {
  it('should rebuild each field options from its own option rows, in position order', () => {
    const flatFieldMetadataMaps = buildFlatFieldMetadataMaps();
    const flatFieldMetadataOptionMaps = buildFlatFieldMetadataOptionMaps([
      {
        fieldUniversalIdentifier: STAGE_FIELD_UNIVERSAL_IDENTIFIER,
        position: 2,
      },
      {
        fieldUniversalIdentifier: PRIORITY_FIELD_UNIVERSAL_IDENTIFIER,
        position: 1,
      },
      {
        fieldUniversalIdentifier: STAGE_FIELD_UNIVERSAL_IDENTIFIER,
        position: 0,
      },
      {
        fieldUniversalIdentifier: PRIORITY_FIELD_UNIVERSAL_IDENTIFIER,
        position: 0,
      },
      {
        fieldUniversalIdentifier: STAGE_FIELD_UNIVERSAL_IDENTIFIER,
        position: 1,
      },
    ]);

    restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation({
      allFlatEntityMapsToMutate: {
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps,
      },
    });

    const getOptionIds = (fieldUniversalIdentifier: string) =>
      flatFieldMetadataMaps.byUniversalIdentifier[
        fieldUniversalIdentifier
      ]?.options?.map((option) => option.id);

    expect(getOptionIds(STAGE_FIELD_UNIVERSAL_IDENTIFIER)).toEqual([
      `${STAGE_FIELD_UNIVERSAL_IDENTIFIER}-option-2`,
      `${STAGE_FIELD_UNIVERSAL_IDENTIFIER}-option-4`,
      `${STAGE_FIELD_UNIVERSAL_IDENTIFIER}-option-0`,
    ]);
    expect(getOptionIds(PRIORITY_FIELD_UNIVERSAL_IDENTIFIER)).toEqual([
      `${PRIORITY_FIELD_UNIVERSAL_IDENTIFIER}-option-3`,
      `${PRIORITY_FIELD_UNIVERSAL_IDENTIFIER}-option-1`,
    ]);
  });
});
