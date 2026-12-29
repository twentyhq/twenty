import { useGetMyFirstConnectedAccountIdOfApplication } from '@/accounts/hooks/useGetMyFirstConnectedAccountIdOfApplication';
import { jevAvailabilitySelector } from '@/ai/states/selectors/jevAvailabilitySelector';
import { isWorkspaceCustomApplication } from '@/applications/utils/isWorkspaceCustomApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { useFindManyMcpServers } from '@/mcp-servers/hooks/useFindManyMcpServers';
import { getMcpServerToolLabel } from '@/mcp-servers/utils/getMcpServerToolLabel';
import { AgentMenuItem } from '@/side-panel/pages/workflow/action/components/AgentMenuItem';
import { McpToolMenuItem } from '@/side-panel/pages/workflow/action/components/McpToolMenuItem';
import { ToolMenuItem } from '@/side-panel/pages/workflow/action/components/ToolMenuItem';
import { WorkflowActionMenuItems } from '@/side-panel/pages/workflow/action/components/WorkflowActionMenuItems';
import { sortWorkflowActionLogicFunctions } from '@/side-panel/pages/workflow/action/utils/sortWorkflowActionLogicFunctions';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useWorkspaceFeatureFlagsMap } from '@/workspace/hooks/useWorkspaceFeatureFlagsMap';
import { type WorkflowActionType } from '@/workflow/types/Workflow';
import { SidePanelStepListContainer } from '@/workflow/workflow-steps/components/SidePanelWorkflowSelectStepContainer';
import { SidePanelWorkflowSelectStepTitle } from '@/workflow/workflow-steps/components/SidePanelWorkflowSelectStepTitle';
import { AI_ACTIONS } from '@/workflow/workflow-steps/workflow-actions/constants/AiActions';
import { CORE_ACTIONS } from '@/workflow/workflow-steps/workflow-actions/constants/CoreActions';
import { FLOW_ACTIONS } from '@/workflow/workflow-steps/workflow-actions/constants/FlowActions';
import { HUMAN_INPUT_ACTIONS } from '@/workflow/workflow-steps/workflow-actions/constants/HumanInputActions';
import { RECORD_ACTIONS } from '@/workflow/workflow-steps/workflow-actions/constants/RecordActions';
import { getLogicFunctionActionConnectionInput } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getLogicFunctionActionConnectionInput';
import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { Fragment, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  isAgentRunnableAsWorkflowStep,
  WORKFLOW_ACTION_FEATURE_FLAGS,
} from 'twenty-shared/workflow';
import {
  FeatureFlagKey,
  FindManyAgentsDocument,
} from '~/generated-metadata/graphql';
import { SidePanelSkeletonLoader } from '~/loading/components/SidePanelSkeletonLoader';

export type WorkflowActionSelection = {
  type: WorkflowActionType;
  defaultSettings?: Record<string, unknown>;
};

export const SidePanelWorkflowSelectAction = ({
  onActionSelected,
}: {
  onActionSelected: (
    selection: WorkflowActionSelection,
  ) => Promise<void> | void;
}) => {
  const { t } = useLingui();
  const [isOpeningStep, setIsOpeningStep] = useState(false);

  const jevAvailability = useAtomStateValue(jevAvailabilitySelector);

  const classifyUnavailableReason =
    jevAvailability === 'NOT_CONFIGURED'
      ? t`Jev API key not configured`
      : t`Jev not allowed by privacy settings`;

  const aiActions = AI_ACTIONS.map((action) =>
    action.type === 'CLASSIFY' && jevAvailability !== 'AVAILABLE'
      ? {
          ...action,
          disabled: true,
          contextualText: classifyUnavailableReason,
        }
      : action,
  );

  const featureFlagsMap = useWorkspaceFeatureFlagsMap();

  const isActionEnabled = ({ type }: { type: WorkflowActionType }) => {
    // Hidden from the picker only, so the AI workflow tools can still add it
    if (type === 'WAIT_FOR_EVENT') {
      return featureFlagsMap[FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED] === true;
    }

    const featureFlag = WORKFLOW_ACTION_FEATURE_FLAGS[type];

    return !isDefined(featureFlag) || featureFlagsMap[featureFlag] === true;
  };

  const logicFunctions = useAtomStateValue(logicFunctionsSelector);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const toolFunctions = sortWorkflowActionLogicFunctions({
    logicFunctions: logicFunctions.filter(
      (fn) =>
        isDefined(fn.workflowActionTriggerSettings) &&
        isDefined(fn.applicationId) &&
        !isWorkspaceCustomApplication(
          { id: fn.applicationId },
          currentWorkspace,
        ),
    ),
    installedApplications: currentWorkspace?.installedApplications ?? [],
  });

  const { data: agentsData } = useQuery(FindManyAgentsDocument, {
    fetchPolicy: 'cache-and-network',
  });

  const stepAgents = (agentsData?.findManyAgents ?? []).filter(
    isAgentRunnableAsWorkflowStep,
  );

  const selectAction = (selection: WorkflowActionSelection) => {
    const pendingSelection = onActionSelected(selection);

    if (pendingSelection === undefined) {
      return;
    }

    setIsOpeningStep(true);

    return pendingSelection.finally(() => setIsOpeningStep(false));
  };

  const handleActionClick = (actionType: WorkflowActionType) => {
    return selectAction({ type: actionType });
  };

  const handleAgentClick = (agentId: string) => {
    return selectAction({
      type: 'AI_AGENT',
      defaultSettings: { input: { agentId } },
    });
  };

  const { mcpServers } = useFindManyMcpServers();
  const mcpServersWithTools = mcpServers.filter(
    (mcpServer) => mcpServer.isActive && isNonEmptyArray(mcpServer.tools),
  );

  const handleMcpToolClick = ({
    mcpServerId,
    toolName,
  }: {
    mcpServerId: string;
    toolName: string;
  }) => {
    return selectAction({
      type: 'MCP_TOOL',
      defaultSettings: { input: { mcpServerId, toolName } },
    });
  };

  const getMyFirstConnectedAccountIdOfApplication =
    useGetMyFirstConnectedAccountIdOfApplication();

  const handleFunctionClick = (
    logicFunction: Pick<
      LogicFunction,
      'id' | 'applicationId' | 'workflowActionTriggerSettings'
    >,
  ) => {
    return selectAction({
      type: 'LOGIC_FUNCTION',
      defaultSettings: {
        input: {
          logicFunctionId: logicFunction.id,
          logicFunctionInput: getLogicFunctionActionConnectionInput({
            inputSchema:
              logicFunction.workflowActionTriggerSettings?.inputSchema,
            connectedAccountId: getMyFirstConnectedAccountIdOfApplication(
              logicFunction.applicationId ?? undefined,
            ),
          }),
        },
      },
    });
  };

  if (isOpeningStep) {
    return <SidePanelSkeletonLoader />;
  }

  return (
    <SidePanelStepListContainer>
      <SidePanelWorkflowSelectStepTitle>
        {t`Data`}
      </SidePanelWorkflowSelectStepTitle>
      <WorkflowActionMenuItems
        actions={RECORD_ACTIONS.filter(isActionEnabled)}
        onClick={handleActionClick}
      />

      <SidePanelWorkflowSelectStepTitle>
        {t`AI`}
      </SidePanelWorkflowSelectStepTitle>
      <WorkflowActionMenuItems
        actions={aiActions.filter(isActionEnabled)}
        onClick={handleActionClick}
      />

      {stepAgents.length > 0 && (
        <>
          <SidePanelWorkflowSelectStepTitle>
            {t`Agents`}
          </SidePanelWorkflowSelectStepTitle>
          {stepAgents.map((agent) => (
            <AgentMenuItem
              key={agent.id}
              agent={agent}
              onClick={() => handleAgentClick(agent.id)}
            />
          ))}
        </>
      )}

      <SidePanelWorkflowSelectStepTitle>
        {t`Flow`}
      </SidePanelWorkflowSelectStepTitle>
      <WorkflowActionMenuItems
        actions={FLOW_ACTIONS.filter(isActionEnabled)}
        onClick={handleActionClick}
      />

      <SidePanelWorkflowSelectStepTitle>
        {t`Core`}
      </SidePanelWorkflowSelectStepTitle>
      <WorkflowActionMenuItems
        actions={CORE_ACTIONS.filter(isActionEnabled)}
        onClick={handleActionClick}
      />

      <SidePanelWorkflowSelectStepTitle>
        {t`Human Input`}
      </SidePanelWorkflowSelectStepTitle>
      <WorkflowActionMenuItems
        actions={HUMAN_INPUT_ACTIONS.filter(isActionEnabled)}
        onClick={handleActionClick}
      />

      {mcpServersWithTools.map((mcpServer) => (
        <Fragment key={mcpServer.id}>
          <SidePanelWorkflowSelectStepTitle>
            {mcpServer.label}
          </SidePanelWorkflowSelectStepTitle>
          {mcpServer.tools.map((tool) => (
            <McpToolMenuItem
              key={tool.name}
              label={getMcpServerToolLabel(tool)}
              description={tool.description}
              onClick={() =>
                handleMcpToolClick({
                  mcpServerId: mcpServer.id,
                  toolName: tool.name,
                })
              }
            />
          ))}
        </Fragment>
      ))}

      {toolFunctions.length > 0 && (
        <>
          <SidePanelWorkflowSelectStepTitle>
            {t`Other`}
          </SidePanelWorkflowSelectStepTitle>
          {toolFunctions.map((fn) => (
            <ToolMenuItem
              key={fn.id}
              logicFunction={fn}
              onClick={() => handleFunctionClick(fn)}
            />
          ))}
        </>
      )}
    </SidePanelStepListContainer>
  );
};
