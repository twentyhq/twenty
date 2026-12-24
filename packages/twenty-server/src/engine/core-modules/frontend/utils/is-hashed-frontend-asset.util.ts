import { FRONT_COMPONENT_MCP_APP_RUNTIME_PATH } from 'twenty-shared/application';

export const isHashedFrontendAsset = (relativePath: string): boolean =>
  relativePath.startsWith('assets/') &&
  relativePath !== FRONT_COMPONENT_MCP_APP_RUNTIME_PATH;
