import { FieldMetadataType } from 'twenty-shared/types';

import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const OPPORTUNITY_OBJECT_METADATA_ID = '20202020-0000-4000-8000-000000000001';
const AMOUNT_FIELD_METADATA_ID = '20202020-0000-4000-8000-000000000002';

const amountField = getFlatFieldMetadataMock({
  id: AMOUNT_FIELD_METADATA_ID,
  universalIdentifier: 'opportunity-amount',
  objectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
  objectMetadataUniversalIdentifier: 'opportunity',
  type: FieldMetadataType.NUMBER,
  name: 'amount',
  label: 'Amount',
});

const opportunity = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_METADATA_ID,
  universalIdentifier: 'opportunity',
  nameSingular: 'opportunity',
  namePlural: 'opportunities',
  fieldIds: [AMOUNT_FIELD_METADATA_ID],
});

const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> = {
  byUniversalIdentifier: { [opportunity.universalIdentifier]: opportunity },
  universalIdentifierById: {
    [opportunity.id]: opportunity.universalIdentifier,
  },
  universalIdentifiersByApplicationId: {},
};

const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> = {
  byUniversalIdentifier: { [amountField.universalIdentifier]: amountField },
  universalIdentifierById: {
    [amountField.id]: amountField.universalIdentifier,
  },
  universalIdentifiersByApplicationId: {},
};

const resolve = (
  reference: Partial<
    Parameters<typeof resolveFieldMetadataReferenceOrThrow>[0]
  >,
) =>
  resolveFieldMetadataReferenceOrThrow({
    objectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    ...reference,
  });

describe('resolveFieldMetadataReferenceOrThrow', () => {
  it('returns the id when one is given, without looking up the name', () => {
    expect(
      resolve({ fieldMetadataId: 'explicit-id', fieldName: 'unknown' }),
    ).toBe('explicit-id');
  });

  it('resolves a field name on the given object', () => {
    expect(resolve({ fieldName: 'amount' })).toBe(AMOUNT_FIELD_METADATA_ID);
  });

  it('names the argument to provide when neither is given', () => {
    expect(() => resolve({ argumentName: 'errorFieldName' })).toThrow(
      "Provide errorFieldName, or the field's id.",
    );
  });

  it('names the object and points to get_field_metadata when the field is unknown', () => {
    expect(() => resolve({ fieldName: 'stage' })).toThrow(
      'Field "stage" not found on opportunity. get_field_metadata lists its fields.',
    );
  });
});
