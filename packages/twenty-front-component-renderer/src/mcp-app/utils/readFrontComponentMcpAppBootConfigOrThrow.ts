import {
  FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID,
  type FrontComponentMcpAppBootConfig,
  frontComponentMcpAppBootConfigSchema,
} from 'twenty-shared/application';
import { CustomError, isDefined } from 'twenty-shared/utils';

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
