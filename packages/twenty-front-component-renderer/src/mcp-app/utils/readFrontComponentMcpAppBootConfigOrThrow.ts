import {
  FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID,
  type FrontComponentMcpAppBootConfig,
} from 'twenty-shared/application';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

const frontComponentMcpAppBootConfigSchema = z.object({
  frontComponentId: z.string(),
  apiUrl: z.string(),
  functionsBaseUrl: z.string().nullable(),
  workspaceUrl: z.string(),
}) satisfies z.ZodType<FrontComponentMcpAppBootConfig>;

export const readFrontComponentMcpAppBootConfigOrThrow = (
  targetDocument: Document,
): FrontComponentMcpAppBootConfig => {
  const bootConfigElement = targetDocument.getElementById(
    FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID,
  );

  if (!isDefined(bootConfigElement)) {
    throw new CustomError(
      'The MCP App document has no boot config',
      'FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_MISSING',
    );
  }

  return frontComponentMcpAppBootConfigSchema.parse(
    JSON.parse(bootConfigElement.textContent ?? ''),
  );
};
