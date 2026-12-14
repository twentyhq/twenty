import { PUBLISH_FRONT_COMPONENT_TOOL } from 'src/engine/metadata-modules/ai/ai-front-component/constants/publish-front-component-tool.constant';

import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

// MCP hosts confirm destructive calls with the user, as for application changes
export const isFrontComponentPublishApproved = (
  context: Pick<ToolContext, 'approvedToolName' | 'isMcpClientCall'>,
): boolean =>
  context.approvedToolName === PUBLISH_FRONT_COMPONENT_TOOL.name ||
  context.isMcpClientCall === true;
