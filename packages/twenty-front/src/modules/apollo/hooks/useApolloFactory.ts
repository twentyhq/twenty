import { InMemoryCache } from '@apollo/client';
import { useMemo, useRef } from 'react';

import { ApolloFactory, type Options } from '@/apollo/services/ApolloFactory';
import { useHandleUnauthenticatedSession } from '@/auth/hooks/useHandleUnauthenticatedSession';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { appVersionState } from '@/client-config/states/appVersionState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { useUpdateEffect } from '~/hooks/useUpdateEffect';

export const useApolloFactory = (options: Partial<Options> = {}) => {
  // oxlint-disable-next-line twenty/no-state-useref
  const apolloRef = useRef<ApolloFactory | null>(null);

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const appVersion = useAtomStateValue(appVersionState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const { handleUnauthenticatedSession } = useHandleUnauthenticatedSession();

  const { enqueueToast } = useToast();

  const apolloClient = useMemo(() => {
    apolloRef.current = new ApolloFactory({
      uri: `${REACT_APP_SERVER_BASE_URL}/graphql`,
      cache: new InMemoryCache({
        typePolicies: {
          RemoteTable: {
            keyFields: ['name'],
          },
        },
      }),

      defaultOptions: {
        watchQuery: {
          fetchPolicy: 'cache-and-network',
        },
      },
      devtools: { enabled: process.env.IS_DEBUG_MODE === 'true' },
      currentWorkspaceMember: currentWorkspaceMember,
      currentWorkspace: currentWorkspace,
      appVersion,
      onUnauthenticatedError: handleUnauthenticatedSession,
      onAppVersionMismatch: (message) => {
        enqueueToast({
          status: 'error',
          children: message,
          dedupeKey: 'app-version-mismatch',
        });
      },
      onPayloadTooLarge: (message) => {
        enqueueToast({
          status: 'error',
          children: message,
          dedupeKey: 'payload-too-large',
        });
      },
      extraLinks: [],
      isDebugMode: process.env.IS_DEBUG_MODE === 'true',
      ...options,
    });

    return apolloRef.current.getClient();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [enqueueToast]);

  useUpdateEffect(() => {
    if (isDefined(apolloRef.current)) {
      apolloRef.current.updateWorkspaceMember(currentWorkspaceMember);
    }
  }, [currentWorkspaceMember]);

  useUpdateEffect(() => {
    if (isDefined(apolloRef.current)) {
      apolloRef.current.updateCurrentWorkspace(currentWorkspace);
    }
  }, [currentWorkspace]);

  useUpdateEffect(() => {
    if (isDefined(apolloRef.current)) {
      apolloRef.current.updateAppVersion(appVersion);
    }
  }, [appVersion]);

  return apolloClient;
};
