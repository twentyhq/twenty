import { FieldMetadataType } from 'twenty-shared/types';

import { ICON_FIELD_MAX_NUMBER_OF_FILES } from 'src/engine/core-modules/file/files-field/constants/icon-field-max-number-of-files.constant';

export const FILES_MAX_NUMBER_OF_VALUES_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, number>
> = {
  [FieldMetadataType.ICON]: ICON_FIELD_MAX_NUMBER_OF_FILES,
};
