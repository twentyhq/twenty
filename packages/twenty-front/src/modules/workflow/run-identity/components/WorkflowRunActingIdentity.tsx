import { useQuery } from '@apollo/client/react';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { RunIdentityLabel } from '@/workflow/run-identity/components/RunIdentityLabel';
import { GetCoreWorkflowRunIdentityDocument } from '~/generated/graphql';

type WorkflowRunActingIdentityProps = {
  workflowRunId: string;
};

export const WorkflowRunActingIdentity = ({
  workflowRunId,
}: WorkflowRunActingIdentityProps) => {
  const apolloCoreClient = useApolloCoreClient();
  const canReadWorkflows = useHasPermissionFlag(PermissionFlagType.WORKFLOWS);
  const { data } = useQuery(GetCoreWorkflowRunIdentityDocument, {
    client: apolloCoreClient,
    variables: { workflowRunId },
    skip: !canReadWorkflows,
  });

  return isDefined(data?.coreWorkflowRunIdentity) ? (
    <RunIdentityLabel runIdentity={data.coreWorkflowRunIdentity} />
  ) : null;
};
