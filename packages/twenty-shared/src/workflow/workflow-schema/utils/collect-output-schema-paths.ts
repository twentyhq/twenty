import { isObject } from '@sniptt/guards';

import { OUTPUT_SCHEMA_MAX_COLLECTED_PATHS } from '@/workflow/constants/OutputSchemaMaxCollectedPaths';
import { VARIABLE_PATH_MAX_LENGTH } from '@/workflow/constants/VariablePathMaxLength';
import { type BaseOutputSchemaV2 } from '@/workflow/workflow-schema/types/BaseOutputSchema';

export const collectOutputSchemaPaths = (
  schema: BaseOutputSchemaV2,
  prefix = '',
  paths: string[] = [],
): string[] => {
  if (!isObject(schema)) {
    return paths;
  }

  for (const [key, field] of Object.entries(schema)) {
    if (paths.length >= OUTPUT_SCHEMA_MAX_COLLECTED_PATHS) {
      break;
    }

    const path = `${prefix}${key}`;

    if (!isObject(field) || path.length > VARIABLE_PATH_MAX_LENGTH) {
      continue;
    }

    paths.push(path);

    if (!field.isLeaf && isObject(field.value)) {
      collectOutputSchemaPaths(field.value, `${path}.`, paths);
    }
  }

  return paths;
};
