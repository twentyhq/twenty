import { domainConfigurationState } from '@/domain-manager/states/domainConfigurationState';
import {
  type LastAuthenticatedWorkspaceDomain,
  lastAuthenticatedWorkspaceDomainState,
} from '@/domain-manager/states/lastAuthenticatedWorkspaceDomainState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useCallback } from 'react';
import { isDefined, parseJson } from 'twenty-shared/utils';
import { cookieStorage } from '~/utils/cookie-storage';

export const useLastAuthenticatedWorkspaceDomain = () => {
  const domainConfiguration = useAtomStateValue(domainConfigurationState);
  const setLastAuthenticatedWorkspaceDomain = useSetAtomState(
    lastAuthenticatedWorkspaceDomainState,
  );
  const setLastAuthenticateWorkspaceDomainWithCookieAttributes = useCallback(
    (
      params: {
        workspaceId: string;
        workspaceUrl: string;
        hasMultipleWorkspaces: boolean;
      } | null,
    ) => {
      setLastAuthenticatedWorkspaceDomain({
        ...(isDefined(params) ? params : {}),
        cookieAttributes: {
          domain: `.${domainConfiguration.frontDomain}`,
        },
      });
    },
    [setLastAuthenticatedWorkspaceDomain, domainConfiguration.frontDomain],
  );

  const refreshWorkspacePickerFlag = useCallback(
    (workspaceId: string, hasMultipleWorkspaces: boolean) => {
      // Another tab may have changed the last workspace while the user query was in flight.
      const savedWorkspace = parseJson<LastAuthenticatedWorkspaceDomain>(
        cookieStorage.getItem(lastAuthenticatedWorkspaceDomainState.key),
      );

      if (
        savedWorkspace?.workspaceId === workspaceId &&
        savedWorkspace.hasMultipleWorkspaces !== hasMultipleWorkspaces
      ) {
        setLastAuthenticateWorkspaceDomainWithCookieAttributes({
          ...savedWorkspace,
          hasMultipleWorkspaces,
        });
      }
    },
    [setLastAuthenticateWorkspaceDomainWithCookieAttributes],
  );

  return {
    setLastAuthenticateWorkspaceDomain:
      setLastAuthenticateWorkspaceDomainWithCookieAttributes,
    refreshWorkspacePickerFlag,
  };
};
