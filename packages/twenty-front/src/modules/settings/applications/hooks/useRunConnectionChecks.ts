import { connectionCheckFamilyState } from '@/settings/applications/states/connectionCheckFamilyState';
import { connectionChecksInFlightFamilyState } from '@/settings/applications/states/connectionChecksInFlightFamilyState';
import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { RunConnectionChecksDocument } from '~/generated-metadata/graphql';

export const useRunConnectionChecks = () => {
  const store = useStore();

  const [runConnectionChecksMutation] = useMutation(
    RunConnectionChecksDocument,
  );

  const runConnectionChecks = useCallback(
    async (applicationId: string) => {
      const inFlightAtom =
        connectionChecksInFlightFamilyState.atomFamily(applicationId);

      // An app's provider sections mount together and share one run.
      if (store.get(inFlightAtom)) {
        return;
      }

      store.set(inFlightAtom, true);

      const response = await runConnectionChecksMutation({
        variables: { applicationId },
      }).catch(() => undefined);

      store.set(inFlightAtom, false);

      const connectionChecks = response?.data?.runConnectionChecks;

      if (!isDefined(connectionChecks)) {
        return;
      }

      for (const { connectedAccountId, result } of connectionChecks) {
        store.set(
          connectionCheckFamilyState.atomFamily(connectedAccountId),
          result,
        );
      }
    },
    [runConnectionChecksMutation, store],
  );

  return { runConnectionChecks };
};
