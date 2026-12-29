import { type JSONSchema7 } from 'json-schema';

import { filesFieldSchema } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-files-field-or-throw.util';
import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';

export const FILES_VALUE_JSON_SCHEMA: JSONSchema7 =
  toToolJsonSchema(filesFieldSchema);
