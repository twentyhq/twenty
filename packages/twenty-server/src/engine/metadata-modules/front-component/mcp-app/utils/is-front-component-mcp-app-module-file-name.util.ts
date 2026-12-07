import { FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-module-file-names.constant';
import { type FrontComponentMcpAppModuleFileName } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-module-file-name.type';

export const isFrontComponentMcpAppModuleFileName = (
  value: string,
): value is FrontComponentMcpAppModuleFileName =>
  Object.values<string>(FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES).includes(
    value,
  );
