import { isDefined } from 'twenty-shared/utils';

import { type McpAppToolMeta } from 'src/engine/api/mcp/types/mcp-app-tool-meta.type';
import { type McpToolResultDelivery } from 'src/engine/api/mcp/types/mcp-tool-result-delivery.type';

export const getMcpToolResultDelivery = (
  toolMeta: Pick<McpAppToolMeta, 'ui'> | undefined,
): McpToolResultDelivery => {
  if (!isDefined(toolMeta?.ui)) {
    return 'model';
  }

  const visibility = toolMeta.ui.visibility;

  return isDefined(visibility) && !visibility.includes('model')
    ? 'view'
    : 'modelAndView';
};
