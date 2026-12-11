import { type WorkflowRunWorkspaceEntity } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { resolveAutomaticRunWorkspaceMemberId } from 'src/modules/workflow/workflow-executor/utils/resolve-automatic-run-workspace-member-id.util';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const FLAT_WORKSPACE_MEMBER_MAPS = {
  byId: {
    'actor-member-id': { id: 'actor-member-id' },
    'creator-member-id': { id: 'creator-member-id' },
  },
  idByUserWorkspaceId: { 'creator-user-workspace-id': 'creator-member-id' },
} as unknown as Parameters<
  typeof resolveAutomaticRunWorkspaceMemberId
>[0]['flatWorkspaceMemberMaps'];

const buildWorkflowRun = (
  triggerType: WorkflowTriggerType,
  triggerPayload: object,
) =>
  ({
    state: {
      flow: { trigger: { type: triggerType }, steps: [] },
      stepInfos: { trigger: { result: triggerPayload } },
    },
  }) as unknown as Pick<WorkflowRunWorkspaceEntity, 'state'>;

const resolve = (
  workflowRun: Pick<WorkflowRunWorkspaceEntity, 'state'>,
  createdByUserWorkspaceId: string | null = 'creator-user-workspace-id',
) =>
  resolveAutomaticRunWorkspaceMemberId({
    workflowRun,
    workflow: { createdByUserWorkspaceId },
    flatWorkspaceMemberMaps: FLAT_WORKSPACE_MEMBER_MAPS,
  });

describe('resolveAutomaticRunWorkspaceMemberId', () => {
  it('should act as the member who made the database change', () => {
    expect(
      resolve(
        buildWorkflowRun(WorkflowTriggerType.DATABASE_EVENT, {
          workspaceMemberId: 'actor-member-id',
        }),
      ),
    ).toBe('actor-member-id');
  });

  it('should fall back to the creator when the change has no member', () => {
    expect(
      resolve(buildWorkflowRun(WorkflowTriggerType.DATABASE_EVENT, {})),
    ).toBe('creator-member-id');
  });

  it('should fall back to the creator when the member is no longer in the workspace', () => {
    expect(
      resolve(
        buildWorkflowRun(WorkflowTriggerType.DATABASE_EVENT, {
          workspaceMemberId: 'removed-member-id',
        }),
      ),
    ).toBe('creator-member-id');
  });

  it('should ignore a member id in the payload of other triggers', () => {
    expect(
      resolve(
        buildWorkflowRun(WorkflowTriggerType.WEBHOOK, {
          workspaceMemberId: 'actor-member-id',
        }),
      ),
    ).toBe('creator-member-id');
  });

  it('should find no member when the creator is unknown', () => {
    expect(
      resolve(buildWorkflowRun(WorkflowTriggerType.CRON, {}), null),
    ).toBeNull();
    expect(
      resolve(
        buildWorkflowRun(WorkflowTriggerType.CRON, {}),
        'removed-user-workspace-id',
      ),
    ).toBeNull();
  });
});
