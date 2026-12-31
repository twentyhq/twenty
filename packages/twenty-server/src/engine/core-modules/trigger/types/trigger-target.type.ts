export type LogicFunctionTriggerTarget = {
  type: 'LOGIC_FUNCTION';
  logicFunctionId: string;
  retryLimit: number | null;
};

export type AgentTriggerTarget = {
  type: 'AGENT';
  agentId: string;
};

export type WorkflowTriggerTarget = {
  type: 'WORKFLOW';
  workflowId: string;
  coreWorkflowVersionId: string;
};

export type ConversationTriggerTarget = {
  type: 'CONVERSATION';
  inboxThreadId: string;
  userWorkspaceId: string;
  // The application the member subscribed through, whose access limits what the trigger reads
  memberApplicationId: string | null;
};

export type TriggerTarget =
  | LogicFunctionTriggerTarget
  | AgentTriggerTarget
  | WorkflowTriggerTarget
  | ConversationTriggerTarget;

export type TriggerTargetType = TriggerTarget['type'];
