import { type InputSchema } from '@/workflow/types/InputSchema';
import { type BaseOutputSchemaV2 } from '@/workflow/workflow-schema/types/BaseOutputSchema';
import { isDefined } from '@/utils';

import { inputSchemaToOutputSchema } from '@/logic-function/input-schema-to-output-schema';

// Undefined when the declaration yields no fields, so callers fall back to expectedOutputSchema
export const getDeclaredOutputSchema = (
  declaredOutputSchema: InputSchema | null | undefined,
): BaseOutputSchemaV2 | undefined => {
  if (!isDefined(declaredOutputSchema)) {
    return undefined;
  }

  const outputSchema = inputSchemaToOutputSchema(declaredOutputSchema);

  return Object.keys(outputSchema).length > 0 ? outputSchema : undefined;
};
