import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { hasWorkflowVersionTriggerPublicationChanged } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/utils/has-workflow-version-trigger-publication-changed.util';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const buildVersion = ({
  status,
  pattern = '0 9 * * 1',
}: {
  status: WorkflowVersionStatus;
  pattern?: string;
}): Pick<UniversalFlatWorkflowVersion, 'status' | 'triggers'> => ({
  status,
  triggers: [
    {
      name: 'Schedule',
      type: WorkflowTriggerType.CRON,
      settings: { type: 'CUSTOM', pattern, outputSchema: {} },
    },
  ],
});

describe('hasWorkflowVersionTriggerPublicationChanged', () => {
  it('should be true when the status changes', () => {
    expect(
      hasWorkflowVersionTriggerPublicationChanged({
        existingWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.DRAFT,
        }),
        updatedWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.ACTIVE,
        }),
      }),
    ).toBe(true);
  });

  it('should be true for a version that is not stored yet', () => {
    expect(
      hasWorkflowVersionTriggerPublicationChanged({
        existingWorkflowVersion: undefined,
        updatedWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.DRAFT,
        }),
      }),
    ).toBe(true);
  });

  it('should be true when the trigger of an active version changes', () => {
    expect(
      hasWorkflowVersionTriggerPublicationChanged({
        existingWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.ACTIVE,
        }),
        updatedWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.ACTIVE,
          pattern: '0 10 * * 1',
        }),
      }),
    ).toBe(true);
  });

  it('should be false when an active version keeps its trigger', () => {
    expect(
      hasWorkflowVersionTriggerPublicationChanged({
        existingWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.ACTIVE,
        }),
        updatedWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.ACTIVE,
        }),
      }),
    ).toBe(false);
  });

  it('should be false when the trigger of a draft changes', () => {
    expect(
      hasWorkflowVersionTriggerPublicationChanged({
        existingWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.DRAFT,
        }),
        updatedWorkflowVersion: buildVersion({
          status: WorkflowVersionStatus.DRAFT,
          pattern: '0 10 * * 1',
        }),
      }),
    ).toBe(false);
  });
});
