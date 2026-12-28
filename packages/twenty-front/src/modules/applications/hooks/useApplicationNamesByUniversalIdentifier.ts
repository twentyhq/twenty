import { useMemo } from 'react';

import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useApplicationNamesByUniversalIdentifier = (): Record<
  string,
  string
> => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  return useMemo(
    () =>
      Object.fromEntries(
        (currentWorkspace?.installedApplications ?? []).map((application) => [
          application.universalIdentifier,
          getApplicationDisplayName({ application, currentWorkspace }),
        ]),
      ),
    [currentWorkspace],
  );
};
