import { useQuery } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import { RunIdentityLabel } from '@/workflow/run-identity/components/RunIdentityLabel';
import { GetCoreWorkflowDocument } from '~/generated/graphql';

type WorkflowRunIdentityWarningProps = {
  coreWorkflowId: string;
  trigger: WorkflowTrigger | null;
};

export const WorkflowRunIdentityWarning = ({
  coreWorkflowId,
  trigger,
}: WorkflowRunIdentityWarningProps) => {
  const { data } = useQuery(GetCoreWorkflowDocument, {
    client: useApolloCoreClient(),
    variables: { coreWorkflowId },
  });

  if (
    !isDefined(trigger) ||
    trigger.type === 'MANUAL' ||
    !isDefined(data?.coreWorkflow) ||
    data.coreWorkflow.runsAs?.isAvailable === true
  ) {
    return null;
  }

  return <RunIdentityLabel runIdentity={data.coreWorkflow.runsAs} />;
};
