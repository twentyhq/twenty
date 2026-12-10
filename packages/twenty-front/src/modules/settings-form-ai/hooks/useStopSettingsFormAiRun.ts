import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { settingsFormAiActiveRunComponentState } from '@/settings-form-ai/states/settingsFormAiActiveRunComponentState';
import { type SettingsFormAiRun } from '@/settings-form-ai/types/SettingsFormAiRun';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { StopGenerateDocument } from '~/generated-metadata/graphql';

export const useStopSettingsFormAiRun = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { enqueueToast } = useToast();
  const activeRunAtom = useAtomComponentStateCallbackState(
    settingsFormAiActiveRunComponentState,
  );

  return useCallback((): SettingsFormAiRun | null => {
    const run = store.get(activeRunAtom);

    if (!isDefined(run)) {
      return null;
    }

    store.set(activeRunAtom, null);
    run.abortController.abort();
    apolloClient
      .mutate({
        mutation: StopGenerateDocument,
        variables: { input: { runId: run.runId } },
      })
      .catch((error) => enqueueToast(getToastOptionsFromError({ error })));

    return run;
  }, [activeRunAtom, apolloClient, enqueueToast, store]);
};
