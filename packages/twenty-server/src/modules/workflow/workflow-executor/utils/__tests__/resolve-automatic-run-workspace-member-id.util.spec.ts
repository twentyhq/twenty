import { resolveAutomaticRunWorkspaceMemberId } from 'src/modules/workflow/workflow-executor/utils/resolve-automatic-run-workspace-member-id.util';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const FLAT_WORKSPACE_MEMBER_MAPS = {
  byId: {
    'actor-member-id': { userId: 'actor-user-id', deletedAt: null },
    'removed-member-id': {
      userId: 'removed-user-id',
      deletedAt: '2026-01-01T00:00:00.000Z',
    },
    'creator-member-id': { userId: 'creator-user-id', deletedAt: null },
  },
  idByUserWorkspaceId: { 'creator-user-workspace-id': 'creator-member-id' },
  userWorkspaceIdByUserId: {
    'actor-user-id': 'actor-user-workspace-id',
    'removed-user-id': 'removed-user-workspace-id',
    'creator-user-id': 'creator-user-workspace-id',
  },
};

const resolve = ({
  triggerType = WorkflowTriggerType.DATABASE_EVENT,
  triggerPayload = {},
  createdByUserWorkspaceId = 'creator-user-workspace-id',
}: {
  triggerType?: WorkflowTriggerType;
  triggerPayload?: object;
  createdByUserWorkspaceId?: string | null;
}) =>
  resolveAutomaticRunWorkspaceMemberId({
    triggerType,
    triggerPayload,
    createdByUserWorkspaceId,
    flatWorkspaceMemberMaps: FLAT_WORKSPACE_MEMBER_MAPS,
  });

describe('resolveAutomaticRunWorkspaceMemberId', () => {
  it('should act as the member who made the database change', () => {
    expect(
      resolve({ triggerPayload: { workspaceMemberId: 'actor-member-id' } }),
    ).toBe('actor-member-id');
  });

  it('should fall back to the creator when the change has no member', () => {
    expect(resolve({})).toBe('creator-member-id');
  });

  it('should fall back to the creator when the member left the workspace', () => {
    expect(
      resolve({ triggerPayload: { workspaceMemberId: 'removed-member-id' } }),
    ).toBe('creator-member-id');
    expect(
      resolve({ triggerPayload: { workspaceMemberId: 'unknown-member-id' } }),
    ).toBe('creator-member-id');
  });

  it('should ignore a member id in the payload of other triggers', () => {
    expect(
      resolve({
        triggerType: WorkflowTriggerType.WEBHOOK,
        triggerPayload: { workspaceMemberId: 'actor-member-id' },
      }),
    ).toBe('creator-member-id');
  });

  it('should find no member when the creator is unknown', () => {
    expect(
      resolve({
        triggerType: WorkflowTriggerType.CRON,
        createdByUserWorkspaceId: null,
      }),
    ).toBeNull();
    expect(
      resolve({
        triggerType: WorkflowTriggerType.CRON,
        createdByUserWorkspaceId: 'removed-user-workspace-id',
      }),
    ).toBeNull();
  });
});
