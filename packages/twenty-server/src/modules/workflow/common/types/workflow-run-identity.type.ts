import { type AiRunScope } from 'twenty-shared/ai';

export type WorkflowRunAuthority =
  | { type: 'workspaceMember'; workspaceMemberId: string }
  | { type: 'application' };

export type WorkflowRunLimit =
  | { type: 'agent'; agentId: string }
  | { type: 'application'; applicationId: string }
  | { type: 'scope'; scope: AiRunScope };

// References only: each step resolves the roles again, so revoked access applies to runs already started
export type WorkflowRunIdentity = {
  authority: WorkflowRunAuthority;
  limits: WorkflowRunLimit[];
};
