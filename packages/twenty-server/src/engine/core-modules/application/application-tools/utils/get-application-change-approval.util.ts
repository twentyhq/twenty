import { PROPOSE_TOOL_CALL_TOOL_NAME } from 'twenty-shared/ai';

import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export type ApplicationChangeApproval =
  | { isApproved: true; isApprovedInTwenty: boolean }
  | { isApproved: false; output: ToolOutput };

// Installing, removing or configuring an app changes what code runs in the
// workspace, so a person always confirms it: in Twenty through the approval
// card, or in the host of an external MCP client before it sends the call
export const getApplicationChangeApproval = ({
  context,
  toolName,
  actionDescription,
}: {
  context: Pick<ToolContext, 'approvedToolName' | 'isMcpClientCall'>;
  toolName: string;
  actionDescription: string;
}): ApplicationChangeApproval => {
  if (context.approvedToolName === toolName) {
    return { isApproved: true, isApprovedInTwenty: true };
  }

  if (context.isMcpClientCall === true) {
    return { isApproved: true, isApprovedInTwenty: false };
  }

  return {
    isApproved: false,
    output: {
      success: false,
      message: `${actionDescription} needs the user's approval`,
      error: `Propose ${toolName} with ${PROPOSE_TOOL_CALL_TOOL_NAME} so the user can review and approve it. Do not ask them to confirm in a message first: the approval card is the confirmation.`,
    },
  };
};
