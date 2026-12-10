import { useApplicationChipData } from '@/applications/hooks/useApplicationChipData';
import { useIsThirdPartyApplication } from '@/applications/hooks/useIsThirdPartyApplication';
import { type WorkflowDiagramStepNodeData } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { useWorkflowNodeApplicationId } from '@/workflow/workflow-diagram/workflow-nodes/hooks/useWorkflowNodeApplicationId';
import { getActionHeaderTypeOrThrow } from '@/workflow/workflow-steps/workflow-actions/utils/getActionHeaderTypeOrThrow';
import { useLingui } from '@lingui/react/macro';

export const useWorkflowNodeLabel = (
  data: WorkflowDiagramStepNodeData,
): string => {
  const { t } = useLingui();

  const applicationId = useWorkflowNodeApplicationId(data);

  const isThirdPartyApplication = useIsThirdPartyApplication(applicationId);

  const { applicationChipData } = useApplicationChipData({ applicationId });

  if (isThirdPartyApplication) {
    const applicationName = applicationChipData.name;

    return data.nodeType === 'trigger'
      ? t`${applicationName} trigger`
      : applicationName;
  }

  return data.nodeType === 'action'
    ? t(getActionHeaderTypeOrThrow(data.actionType))
    : t`Trigger`;
};
