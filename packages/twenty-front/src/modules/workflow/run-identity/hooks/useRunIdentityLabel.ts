import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  type RunIdentityDescription,
  RunIdentityType,
} from '~/generated/graphql';

export const useRunIdentityLabel = () => {
  const { t } = useLingui();

  const getRunIdentityLabel = (
    runIdentity:
      | Pick<RunIdentityDescription, 'type' | 'name' | 'isAvailable'>
      | null
      | undefined,
  ) => {
    if (!isDefined(runIdentity)) {
      return t`Can't run: nobody is set for it to run as`;
    }

    const { type, name, isAvailable } = runIdentity;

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

  return { getRunIdentityLabel };
};
