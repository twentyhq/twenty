import {
  FieldMetadataType,
  type FieldMetadataDefaultValueIcon,
} from 'twenty-shared/types';

import { validateIconFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-icon-flat-field-metadata.util';

const callValidator = (defaultValue: FieldMetadataDefaultValueIcon | null) =>
  validateIconFlatFieldMetadata({
    flatEntityToValidate: {
      type: FieldMetadataType.ICON,
      name: 'testIconField',
      defaultValue,
    },
  } as Parameters<typeof validateIconFlatFieldMetadata>[0]);

describe('validateIconFlatFieldMetadata', () => {
  it('should return no errors without a default value', () => {
    expect(callValidator(null)).toEqual([]);
  });

  it('should return no errors for palette or empty default colors', () => {
    expect(
      callValidator({
        name: "'IconBug'",
        color: "'blue'",
        backgroundColor: "''",
      }),
    ).toEqual([]);
  });

  it('should return an error for each default color outside the palette', () => {
    const errors = callValidator({
      name: "'IconBug'",
      color: "'#ff0000'",
      backgroundColor: "'teal'",
    });

    expect(errors.map(({ value }) => value)).toEqual(["'#ff0000'", "'teal'"]);
  });
});
