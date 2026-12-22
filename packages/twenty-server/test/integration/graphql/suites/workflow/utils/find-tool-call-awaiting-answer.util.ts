import { waitForWorkflowRunStepStatus } from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

type ToolCallAwaitingAnswer = {
  threadId: string;
  toolCallId: string;
  toolOutput: { result: Record<string, unknown> };
};

export const findToolCallAwaitingAnswer = async ({
  workflowRunId,
  stepId,
}: {
  workflowRunId: string;
  stepId: string;
}): Promise<ToolCallAwaitingAnswer> => {
  await waitForWorkflowRunStepStatus(workflowRunId, stepId, 'PENDING');

  const [toolCall]: ToolCallAwaitingAnswer[] =
    await global.testDataSource.query(
      `SELECT message."threadId", part."toolCallId", part."toolOutput"
       FROM core."pendingWakeUp" wakeup
       JOIN "${SCHEMA}"."inboxMessage" message
         ON message."threadId"::text = wakeup.condition->>'threadId'
       JOIN "${SCHEMA}"."inboxMessagePart" part ON part."messageId" = message.id
       WHERE wakeup."ownerType" = 'WORKFLOW_STEP' AND wakeup."ownerId" = $1
         AND wakeup."ownerKey" = $2 AND wakeup.condition->>'type' = 'ANSWER'
         AND part."toolName" = 'propose_tool_call'
         AND part."toolOutput"->'result'->>'status' = 'pending'`,
      [workflowRunId, stepId],
    );

  jestExpectToBeDefined(toolCall);

  return toolCall;
};
