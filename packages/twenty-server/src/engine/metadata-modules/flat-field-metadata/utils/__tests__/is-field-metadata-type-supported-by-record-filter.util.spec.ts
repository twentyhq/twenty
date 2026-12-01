import { FieldMetadataType } from 'twenty-shared/types';

import { isFieldMetadataTypeSupportedByRecordFilter } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-field-metadata-type-supported-by-record-filter.util';

const UNSUPPORTED_FIELD_METADATA_TYPES = [
  FieldMetadataType.NUMERIC,
  FieldMetadataType.POSITION,
  FieldMetadataType.RICH_TEXT,
  FieldMetadataType.TS_VECTOR,
];

const SUPPORTED_FIELD_METADATA_TYPES = Object.values(FieldMetadataType).filter(
  (fieldMetadataType) =>
    !UNSUPPORTED_FIELD_METADATA_TYPES.includes(fieldMetadataType),
);

describe('isFieldMetadataTypeSupportedByRecordFilter', () => {
  it.each(SUPPORTED_FIELD_METADATA_TYPES)(
    'should support %s fields',
    (fieldMetadataType) => {
      expect(
        isFieldMetadataTypeSupportedByRecordFilter(fieldMetadataType),
      ).toBe(true);
    },
  );

  it.each(UNSUPPORTED_FIELD_METADATA_TYPES)(
    'should not support %s fields',
    (fieldMetadataType) => {
      expect(
        isFieldMetadataTypeSupportedByRecordFilter(fieldMetadataType),
      ).toBe(false);
    },
  );
});
