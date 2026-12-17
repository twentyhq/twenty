import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { settingsFormAiActiveRunIdComponentState } from '@/settings-form-ai/states/settingsFormAiActiveRunIdComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { StopGenerateDocument } from '~/generated-metadata/graphql';

export const useStopSettingsFormAiRun = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { enqueueToast } = useToast();
  const activeRunIdAtom = useAtomComponentStateCallbackState(
    settingsFormAiActiveRunIdComponentState,
  );

  return useCallback((): string | null => {
    const runId = store.get(activeRunIdAtom);

    if (!isDefined(runId)) {
      return null;
    }

    store.set(activeRunIdAtom, null);
    apolloClient
      .mutate({
        mutation: StopGenerateDocument,
        variables: { input: { runId } },
      })
      .catch((error) => enqueueToast(getToastOptionsFromError({ error })));

    return runId;
  }, [activeRunIdAtom, apolloClient, enqueueToast, store]);
};
