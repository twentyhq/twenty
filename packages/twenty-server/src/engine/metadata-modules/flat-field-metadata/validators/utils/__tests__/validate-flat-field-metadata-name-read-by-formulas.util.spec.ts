import { validateFlatFieldMetadataNameReadByFormulas } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-name-read-by-formulas.util';

const UNIVERSAL_FLAT_FIELD_METADATA_MAPS = {
  byUniversalIdentifier: {
    'total-uid': {
      formula: {
        tree: {
          type: 'ARITHMETIC' as const,
          operator: 'MULTIPLY' as const,
          left: {
            type: 'FIELD' as const,
            fieldUniversalIdentifier: 'price-uid',
          },
          right: {
            type: 'FIELD' as const,
            fieldUniversalIdentifier: 'quantity-uid',
          },
        },
      },
    },
    'price-uid': { formula: null },
  },
};

const validate = ({
  universalIdentifier,
  name,
}: {
  universalIdentifier: string;
  name: string;
}) =>
  validateFlatFieldMetadataNameReadByFormulas({
    universalIdentifier,
    name,
    universalFlatFieldMetadataMaps: UNIVERSAL_FLAT_FIELD_METADATA_MAPS,
  });

describe('validateFlatFieldMetadataNameReadByFormulas', () => {
  it.each(['now', 'currentWorkspaceMember'])(
    'should refuse the reserved name %s for a field a formula reads',
    (name) => {
      expect(validate({ universalIdentifier: 'price-uid', name })).toEqual([
        expect.objectContaining({ value: name }),
      ]);
    },
  );

  it('should accept a reserved name for a field no formula reads', () => {
    expect(validate({ universalIdentifier: 'name-uid', name: 'now' })).toEqual(
      [],
    );
  });

  it('should accept a plain name for a field a formula reads', () => {
    expect(
      validate({ universalIdentifier: 'price-uid', name: 'unitPrice' }),
    ).toEqual([]);
  });
});
