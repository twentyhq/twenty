import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Tag } from 'twenty-ui/primitives/data-display';
import { Text } from 'twenty-ui/primitives/typography';

import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import { RunIdentityLabel } from '@/workflow/run-identity/components/RunIdentityLabel';
import { type RunIdentityDescription } from '~/generated/graphql';

type WorkflowRunIdentityProps = {
  runsAs:
    | Pick<RunIdentityDescription, 'type' | 'name' | 'isAvailable'>
    | null
    | undefined;
  trigger: Pick<WorkflowTrigger, 'type'> | null | undefined;
};

export const WorkflowRunIdentity = ({
  runsAs,
  trigger,
}: WorkflowRunIdentityProps) => {
  const { t } = useLingui();

  if (trigger?.type === 'MANUAL') {
    return (
      <Text size="sm" color="secondary" truncate>
        {t`Runs as the person who starts it`}
      </Text>
    );
  }

  return isDefined(runsAs) ? (
    <RunIdentityLabel runIdentity={runsAs} />
  ) : (
    <Tag color="red">{t`Can't run: nobody is set for it to run as`}</Tag>
  );
};
