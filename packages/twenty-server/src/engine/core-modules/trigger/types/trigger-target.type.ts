export type LogicFunctionTriggerTarget = {
  type: 'LOGIC_FUNCTION';
  logicFunctionId: string;
  retryLimit: number | null;
};

export type AgentTriggerTarget = {
  type: 'AGENT';
  agentId: string;
  agentTriggerId: string;
};

export type WorkflowTriggerTarget = {
  type: 'WORKFLOW';
  workflowId: string;
  coreWorkflowVersionId: string;
};

export type TriggerTarget =
  | LogicFunctionTriggerTarget
  | AgentTriggerTarget
  | WorkflowTriggerTarget;

export type TriggerTargetType = TriggerTarget['type'];
