import { FieldMetadataType } from 'twenty-shared/types';

import { isFieldHoldingFiles } from 'src/engine/core-modules/file/files-field/utils/is-field-holding-files.util';

const FILES_HOLDING_FIELD_TYPES = [
  FieldMetadataType.FILES,
  FieldMetadataType.RICH_TEXT,
  FieldMetadataType.AVATAR,
  FieldMetadataType.ICON,
];

describe('isFieldHoldingFiles', () => {
  it.each(FILES_HOLDING_FIELD_TYPES)('should accept a %s field', (type) => {
    expect(isFieldHoldingFiles({ type })).toBe(true);
  });

  it.each(
    Object.values(FieldMetadataType).filter(
      (type) => !FILES_HOLDING_FIELD_TYPES.includes(type),
    ),
  )('should refuse a %s field', (type) => {
    expect(isFieldHoldingFiles({ type })).toBe(false);
  });
});
