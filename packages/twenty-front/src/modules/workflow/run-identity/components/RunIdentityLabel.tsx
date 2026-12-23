import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Tag } from 'twenty-ui/primitives/data-display';
import { Text } from 'twenty-ui/primitives/typography';

import {
  type RunIdentityDescription,
  RunIdentityType,
} from '~/generated/graphql';

type RunIdentityLabelProps = {
  runIdentity: Pick<RunIdentityDescription, 'type' | 'name' | 'isAvailable'>;
};

export const RunIdentityLabel = ({ runIdentity }: RunIdentityLabelProps) => {
  const { t } = useLingui();
  const { type, name, isAvailable } = runIdentity;

  const getLabel = () => {
    if (!isDefined(name)) {
      return t`Runs as someone who is no longer available`;
    }
    if (!isAvailable) {
      return t`Runs as ${name}, no longer available`;
    }

    switch (type) {
      case RunIdentityType.WORKSPACE_MEMBER:
        return t`Runs as ${name}`;
      case RunIdentityType.API_KEY:
        return t`Runs as the API key ${name}`;
      case RunIdentityType.APPLICATION:
        return t`Runs as the app ${name}`;
      case RunIdentityType.ROLE:
        return t`Runs with the role ${name}`;
    }
  };

  return isAvailable ? (
    <Text size="sm" color="secondary" truncate>
      {getLabel()}
    </Text>
  ) : (
    <Tag color="red">{getLabel()}</Tag>
  );
};
