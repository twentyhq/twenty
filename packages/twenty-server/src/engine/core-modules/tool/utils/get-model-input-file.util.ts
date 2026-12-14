import { isHttpUrl } from 'twenty-shared/utils';
import { z } from 'zod';

import { type ModelInputFile } from 'src/engine/core-modules/tool/types/model-input-file.type';

const TOOL_OUTPUT_WITH_MODEL_INPUT_FILE_SCHEMA = z.object({
  modelInputFile: z.object({
    url: z.string().refine(isHttpUrl),
    filename: z.string(),
    mediaType: z.string(),
    textOffset: z.number().optional(),
  }),
});

export const getModelInputFile = (
  toolOutput: unknown,
): ModelInputFile | undefined => {
  const parsedOutput =
    TOOL_OUTPUT_WITH_MODEL_INPUT_FILE_SCHEMA.safeParse(toolOutput);

  return parsedOutput.success ? parsedOutput.data.modelInputFile : undefined;
};
