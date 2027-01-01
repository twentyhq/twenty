import { type FieldMetadataDefaultValueAvatar } from 'twenty-shared/types';

import { validateAvatarFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-avatar-flat-field-metadata.util';

const callValidator = ({
  defaultValue,
}: {
  defaultValue: FieldMetadataDefaultValueAvatar | null;
}) =>
  validateAvatarFlatFieldMetadata({ flatEntityToValidate: { defaultValue } });

describe('validateAvatarFlatFieldMetadata', () => {
  it('should return no errors for a single default kind with palette colors', () => {
    expect(
      callValidator({
        defaultValue: {
          iconName: "'IconBug'",
          iconColor: "'blue'",
          emoji: "''",
          backgroundColor: null,
        },
      }),
    ).toEqual([]);
  });

  it('should return an error when the default value sets an icon and an emoji', () => {
    expect(
      callValidator({
        defaultValue: {
          iconName: "'IconBug'",
          iconColor: null,
          emoji: "'🚀'",
          backgroundColor: null,
        },
      }),
    ).toHaveLength(1);
  });

  it('should return an error for an unknown default icon', () => {
    const errors = callValidator({
      defaultValue: {
        iconName: "'IconDoesNotExist'",
        iconColor: null,
        emoji: null,
        backgroundColor: null,
      },
    });

    expect(errors.map(({ value }) => value)).toEqual(["'IconDoesNotExist'"]);
  });

  it('should return an error for an unknown default emoji', () => {
    const errors = callValidator({
      defaultValue: {
        iconName: null,
        iconColor: null,
        emoji: "'rocket'",
        backgroundColor: null,
      },
    });

    expect(errors.map(({ value }) => value)).toEqual(["'rocket'"]);
  });

  it('should return no errors for a known default emoji', () => {
    expect(
      callValidator({
        defaultValue: {
          iconName: null,
          iconColor: null,
          emoji: "'🚀'",
          backgroundColor: null,
        },
      }),
    ).toEqual([]);
  });

  it('should return an error for each default color outside the palette', () => {
    const errors = callValidator({
      defaultValue: {
        iconName: "'IconBug'",
        iconColor: "'#ff0000'",
        emoji: null,
        backgroundColor: "'teal'",
      },
    });

    expect(errors.map(({ value }) => value)).toEqual(["'#ff0000'", "'teal'"]);
  });
});
