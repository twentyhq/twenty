import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { FILES_SUB_FIELD_NAME_BY_FIELD_TYPE } from 'src/engine/core-modules/file/files-field/constants/files-sub-field-name-by-field-type.constant';

export const writeFilesValue = <TFilesValue>({
  fieldValue,
  field,
  filesValue,
}: {
  fieldValue: unknown;
  field: { type: FieldMetadataType };
  filesValue: TFilesValue;
}): TFilesValue | Record<string, unknown> => {
  const filesSubFieldName = FILES_SUB_FIELD_NAME_BY_FIELD_TYPE[field.type];

  if (!isDefined(filesSubFieldName)) {
    return filesValue;
  }

  return {
    ...(isPlainObject(fieldValue) ? fieldValue : {}),
    [filesSubFieldName]: filesValue,
  };
};
