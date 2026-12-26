import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useToast } from 'twenty-ui/components/feedback';
import { isDefined } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';

import { useIsThirdPartyApplication } from '@/applications/hooks/useIsThirdPartyApplication';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useActivateWorkflowVersion } from '@/workflow/hooks/useActivateWorkflowVersion';
import { useDeactivateWorkflowVersion } from '@/workflow/hooks/useDeactivateWorkflowVersion';
import {
  CoreWorkflowVersionStatus,
  GetCoreWorkflowDocument,
} from '~/generated/graphql';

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
  const { enqueueToast } = useToast();
  const apolloCoreClient = useApolloCoreClient();
  const { data } = useQuery(GetCoreWorkflowDocument, {
    client: apolloCoreClient,
    fetchPolicy: 'cache-and-network',
    variables: { coreWorkflowId: workflowId },
  });
  const coreWorkflow = data?.coreWorkflow;
  const isApplicationManaged = useIsThirdPartyApplication(
    coreWorkflow?.applicationId,
  );
  const { activateWorkflowVersion } = useActivateWorkflowVersion();
  const { deactivateWorkflowVersion } = useDeactivateWorkflowVersion();

  const isActive = status === CoreWorkflowVersionStatus.ACTIVE;
  const isActivatable =
    status === CoreWorkflowVersionStatus.DEACTIVATED &&
    coreWorkflow?.lastPublishedCoreWorkflowVersionId === coreWorkflowVersionId;

  if (
    !isDefined(coreWorkflow) ||
    isApplicationManaged ||
    (!isActive && !isActivatable)
  ) {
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
          coreWorkflowId: workflowId,
          workflowVersionId: coreWorkflowVersionId,
        });
      }
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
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
