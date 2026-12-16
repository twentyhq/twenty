import { FieldMetadataType } from 'twenty-shared/types';

import { validateCategoriesFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-categories-flat-field-metadata.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

const WORK_CATEGORY = {
  id: '1',
  label: 'Work',
  value: 'WORK',
  icon: 'IconBriefcase',
  position: 0,
};

const callValidator = (categories: unknown) =>
  validateCategoriesFlatFieldMetadata({
    flatEntityToValidate: {
      type: FieldMetadataType.PHONES,
      name: 'phones',
      universalSettings: { categories },
    } as UniversalFlatFieldMetadata<FieldMetadataType.PHONES>,
  } as Parameters<typeof validateCategoriesFlatFieldMetadata>[0]);

describe('validateCategoriesFlatFieldMetadata', () => {
  it('should accept a field without categories', () => {
    expect(callValidator(null)).toEqual([]);
    expect(callValidator(undefined)).toEqual([]);
  });

  it('should accept valid categories', () => {
    expect(
      callValidator([
        WORK_CATEGORY,
        { ...WORK_CATEGORY, id: '2', label: 'Home', value: 'HOME' },
      ]),
    ).toEqual([]);
  });

  it('should reject categories sharing a value', () => {
    const [error] = callValidator([
      WORK_CATEGORY,
      { ...WORK_CATEGORY, id: '2' },
    ]);

    expect(error.message).toBe(
      'Invalid categories in field settings: Category values must be unique',
    );
  });

  it('should reject a category without an icon', () => {
    expect(callValidator([{ ...WORK_CATEGORY, icon: '' }])).toHaveLength(1);
  });
});
