import { createHash } from 'crypto';

import FRONT_COMPONENT_MCP_APP_RUNTIME from 'src/engine/metadata-modules/front-component/mcp-app/constants/generated/front-component-mcp-app-runtime.json';

export const FRONT_COMPONENT_MCP_APP_RUNTIME_CHECKSUM = createHash('sha256')
  .update(JSON.stringify(FRONT_COMPONENT_MCP_APP_RUNTIME))
  .digest('hex');
