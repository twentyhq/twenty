import { type FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-module-file-names.constant';

export type FrontComponentMcpAppModuleFileName =
  (typeof FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES)[keyof typeof FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES];
