import { connectionCheckFamilyState } from '@/settings/applications/states/connectionCheckFamilyState';
import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { RunConnectionCheckDocument } from '~/generated-metadata/graphql';

export const useRunConnectionCheck = () => {
  const store = useStore();

  const [runConnectionCheckMutation] = useMutation(RunConnectionCheckDocument);

  const runConnectionCheck = useCallback(
    async (connectedAccountId: string) => {
      const connectionCheckAtom =
        connectionCheckFamilyState.atomFamily(connectedAccountId);

      // One check in flight per connection, so a refused re-check never discards an answer on its way.
      if (isDefined(store.get(connectionCheckAtom).runId)) {
        return;
      }

      store.set(connectionCheckAtom, (previousConnectionCheck) => ({
        runId: v4(),
        result: previousConnectionCheck.result,
      }));

      const response = await runConnectionCheckMutation({
        variables: { connectedAccountId },
      }).catch(() => undefined);

      store.set(connectionCheckAtom, (previousConnectionCheck) => ({
        runId: null,
        result: isDefined(response)
          ? (response.data?.runConnectionCheck ?? null)
          : previousConnectionCheck.result,
      }));
    },
    [runConnectionCheckMutation, store],
  );

  return { runConnectionCheck };
};
