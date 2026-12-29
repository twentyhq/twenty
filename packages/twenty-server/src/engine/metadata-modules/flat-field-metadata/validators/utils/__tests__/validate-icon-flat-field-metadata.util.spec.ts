import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { validateIconFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-icon-flat-field-metadata.util';

describe('validateIconFlatFieldMetadata', () => {
  it('accepts a field without a default value', () => {
    expect(
      validateIconFlatFieldMetadata({
        flatEntityToValidate: { defaultValue: null },
      }),
    ).toEqual([]);
  });

  it('refuses a default value, which would skip the checks of record writes', () => {
    const defaultValueSentThroughTheMetadataApi = JSON.parse(
      '{ "emoji": "rocket" }',
    );

    expect(
      validateIconFlatFieldMetadata({
        flatEntityToValidate: {
          defaultValue: defaultValueSentThroughTheMetadataApi,
        },
      }),
    ).toEqual([
      expect.objectContaining({
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      }),
    ]);
  });
});
