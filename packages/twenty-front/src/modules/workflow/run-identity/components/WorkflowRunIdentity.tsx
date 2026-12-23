import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Tag } from 'twenty-ui/primitives/data-display';
import { Text } from 'twenty-ui/primitives/typography';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import { RunIdentityLabel } from '@/workflow/run-identity/components/RunIdentityLabel';
import { GetCoreWorkflowDocument } from '~/generated/graphql';

type WorkflowRunIdentityProps = {
  coreWorkflowId: string;
  trigger: WorkflowTrigger | null;
};

export const WorkflowRunIdentity = ({
  coreWorkflowId,
  trigger,
}: WorkflowRunIdentityProps) => {
  const { t } = useLingui();
  const apolloCoreClient = useApolloCoreClient();
  const { data } = useQuery(GetCoreWorkflowDocument, {
    client: apolloCoreClient,
    variables: { coreWorkflowId },
  });

  if (!isDefined(trigger) || !isDefined(data?.coreWorkflow)) {
    return null;
  }

  if (trigger.type === 'MANUAL') {
    return (
      <Text size="sm" color="secondary" truncate>
        {t`Runs as the person who starts it`}
      </Text>
    );
  }

  const { runsAs } = data.coreWorkflow;

  return isDefined(runsAs) ? (
    <RunIdentityLabel runIdentity={runsAs} />
  ) : (
    <Tag color="red">{t`Can't run: nobody is set for it to run as`}</Tag>
  );
};
