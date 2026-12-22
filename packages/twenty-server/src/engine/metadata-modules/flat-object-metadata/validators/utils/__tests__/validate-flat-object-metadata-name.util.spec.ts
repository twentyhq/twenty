import { validateFlatObjectMetadataNames } from 'src/engine/metadata-modules/flat-object-metadata/validators/utils/validate-flat-object-metadata-name.util';

const COMPOSITE_FIELD_TYPE_COLLISION_MESSAGE =
  'This name is used by a field type. Use a different name.';

const validateNames = ({
  nameSingular,
  namePlural,
}: {
  nameSingular: string;
  namePlural: string;
}) =>
  validateFlatObjectMetadataNames({ nameSingular, namePlural }).map(
    ({ message }) => message,
  );

describe('validateFlatObjectMetadataNames', () => {
  it.each([
    { nameSingular: 'icon', namePlural: 'iconItems' },
    { nameSingular: 'actor', namePlural: 'actors' },
    { nameSingular: 'fullName', namePlural: 'fullNameItems' },
  ])(
    'should refuse the singular name $nameSingular used by a composite field type',
    ({ nameSingular, namePlural }) => {
      expect(validateNames({ nameSingular, namePlural })).toEqual([
        COMPOSITE_FIELD_TYPE_COLLISION_MESSAGE,
      ]);
    },
  );

  it('should accept a plural name matching a composite field type', () => {
    expect(
      validateNames({ nameSingular: 'email', namePlural: 'emails' }),
    ).toEqual([]);
  });
});
