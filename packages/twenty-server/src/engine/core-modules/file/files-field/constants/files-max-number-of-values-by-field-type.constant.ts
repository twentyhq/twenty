import { FieldMetadataType } from 'twenty-shared/types';

import { AVATAR_FIELD_MAX_NUMBER_OF_FILES } from 'src/engine/core-modules/file/files-field/constants/avatar-field-max-number-of-files.constant';

export const FILES_MAX_NUMBER_OF_VALUES_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, number>
> = {
  [FieldMetadataType.AVATAR]: AVATAR_FIELD_MAX_NUMBER_OF_FILES,
  [FieldMetadataType.ICON]: AVATAR_FIELD_MAX_NUMBER_OF_FILES,
};
