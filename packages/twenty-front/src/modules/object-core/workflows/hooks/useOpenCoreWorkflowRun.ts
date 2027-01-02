import { StandardObjectNameSingular } from 'twenty-shared/types';

import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useOpenCoreWorkflowRun = () => {
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRecordShowPage } = useOpenRecordShowPage();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';

  const openCoreWorkflowRun = (workflowRunId: string) => {
    const workflowRunRecord = {
      recordId: workflowRunId,
      objectNameSingular: StandardObjectNameSingular.WorkflowRun,
    };

    if (isInSidePanel) {
      openRecordInSidePanel(workflowRunRecord);

      return;
    }

    openRecordShowPage({
      ...workflowRunRecord,
      shouldOpenBesideCurrentPage: true,
    });
  };

  return { openCoreWorkflowRun };
};
