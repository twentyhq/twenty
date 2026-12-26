import { Tag } from 'twenty-ui/primitives/data-display';
import { Text } from 'twenty-ui/primitives/typography';

import { useRunIdentityLabel } from '@/workflow/run-identity/hooks/useRunIdentityLabel';
import { type RunIdentityDescription } from '~/generated/graphql';

type RunIdentityLabelProps = {
  runIdentity:
    | Pick<RunIdentityDescription, 'type' | 'name' | 'isAvailable'>
    | null
    | undefined;
};

export const RunIdentityLabel = ({ runIdentity }: RunIdentityLabelProps) => {
  const { getRunIdentityLabel } = useRunIdentityLabel();

  return runIdentity?.isAvailable === true ? (
    <Text size="sm" color="secondary" truncate>
      {getRunIdentityLabel(runIdentity)}
    </Text>
  ) : (
    <Tag color="red">{getRunIdentityLabel(runIdentity)}</Tag>
  );
};
