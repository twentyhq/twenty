import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getLogicFunctionTokenLimits } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/get-logic-function-token-limits.util';

const SCOPE_LIMIT = {
  type: 'scope' as const,
  scope: { recordsPermissions: { canReadAllRecords: true } },
};

describe('getLogicFunctionTokenLimits', () => {
  it('bounds the token by the agent the caller runs through', () => {
    expect(
      getLogicFunctionTokenLimits({
        type: 'user',
        agentId: 'agent-id',
        limits: [SCOPE_LIMIT],
      } as WorkspaceAuthContext),
    ).toEqual([SCOPE_LIMIT, { type: 'agent', agentId: 'agent-id' }]);
  });

  it('does not repeat an agent already among the limits', () => {
    expect(
      getLogicFunctionTokenLimits({
        type: 'application',
        agentId: 'agent-id',
        limits: [{ type: 'agent', agentId: 'agent-id' }],
      } as WorkspaceAuthContext),
    ).toEqual([{ type: 'agent', agentId: 'agent-id' }]);
  });

  it('adds nothing for a caller with no agent or limits', () => {
    expect(
      getLogicFunctionTokenLimits({ type: 'system' } as WorkspaceAuthContext),
    ).toEqual([]);
  });
});
