import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Button } from 'twenty-ui/primitives/input';

import { useCoreWorkflowForShowPage } from '@/object-core/workflows/hooks/useCoreWorkflowForShowPage';
import { useActivateWorkflowVersion } from '@/workflow/hooks/useActivateWorkflowVersion';
import { useDeactivateWorkflowVersion } from '@/workflow/hooks/useDeactivateWorkflowVersion';
import { CoreWorkflowVersionStatus } from '~/generated/graphql';

export const CoreWorkflowVersionLifecycleButton = ({
  workflowId,
  coreWorkflowVersionId,
  status,
}: {
  workflowId: string;
  coreWorkflowVersionId: string;
  status: CoreWorkflowVersionStatus;
}) => {
  const { t } = useLingui();
  const [isRunning, setIsRunning] = useState(false);
  const { coreWorkflow } = useCoreWorkflowForShowPage({
    coreWorkflowId: workflowId,
  });
  const { activateWorkflowVersion } = useActivateWorkflowVersion();
  const { deactivateWorkflowVersion } = useDeactivateWorkflowVersion();

  const isActive = status === CoreWorkflowVersionStatus.ACTIVE;
  const isActivatable =
    status === CoreWorkflowVersionStatus.DEACTIVATED &&
    coreWorkflow?.lastPublishedVersionId === coreWorkflowVersionId;

  if (!isActive && !isActivatable) {
    return null;
  }

  const handleClick = async () => {
    setIsRunning(true);

    try {
      if (isActive) {
        await deactivateWorkflowVersion({
          workflowVersionId: coreWorkflowVersionId,
        });
      } else {
        await activateWorkflowVersion({
          workflowVersionId: coreWorkflowVersionId,
        });
      }
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Button size="sm" disabled={isRunning} onClick={handleClick}>
      {isActive ? t`Deactivate` : t`Activate`}
    </Button>
  );
};
