import { isObject } from '@sniptt/guards';

import { OUTPUT_SCHEMA_MAX_COLLECTED_PATHS } from '@/workflow/workflow-schema/constants/OutputSchemaMaxCollectedPaths';
import { VARIABLE_PATH_MAX_LENGTH } from '@/workflow/workflow-schema/constants/VariablePathMaxLength';
import { type BaseOutputSchemaV2 } from '@/workflow/workflow-schema/types/BaseOutputSchema';

const addOutputSchemaPaths = ({
  schema,
  prefix,
  paths,
}: {
  schema: BaseOutputSchemaV2;
  prefix: string;
  paths: string[];
}): void => {
  if (!isObject(schema)) {
    return;
  }

  for (const [key, field] of Object.entries(schema)) {
    if (paths.length >= OUTPUT_SCHEMA_MAX_COLLECTED_PATHS) {
      return;
    }

    const path = `${prefix}${key}`;

    if (!isObject(field) || path.length > VARIABLE_PATH_MAX_LENGTH) {
      continue;
    }

    paths.push(path);

    if (!field.isLeaf && isObject(field.value)) {
      addOutputSchemaPaths({ schema: field.value, prefix: `${path}.`, paths });
    }
  }
};

export const collectOutputSchemaPaths = (
  schema: BaseOutputSchemaV2,
): string[] => {
  const paths: string[] = [];

  addOutputSchemaPaths({ schema, prefix: '', paths });

  return paths;
};
