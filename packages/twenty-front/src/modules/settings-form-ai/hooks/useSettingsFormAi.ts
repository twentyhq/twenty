import { isErrorLike } from '@apollo/client/errors';
import { useApolloClient } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { v4 } from 'uuid';

import { getAiChatModelIdForRequest } from '@/ai-chat/utils/getAiChatModelIdForRequest';
import { useStopSettingsFormAiRun } from '@/settings-form-ai/hooks/useStopSettingsFormAiRun';
import { settingsFormAiActiveRunComponentState } from '@/settings-form-ai/states/settingsFormAiActiveRunComponentState';
import { settingsFormAiIntegrationComponentState } from '@/settings-form-ai/states/settingsFormAiIntegrationComponentState';
import { type SettingsFormAiReply } from '@/settings-form-ai/types/SettingsFormAiReply';
import { type SettingsFormAiRun } from '@/settings-form-ai/types/SettingsFormAiRun';
import { describeSettingsFormAiFieldUpdates } from '@/settings-form-ai/utils/describeSettingsFormAiFieldUpdates';
import { findClosestIconName } from '@/settings-form-ai/utils/findClosestIconName';
import { resolveSettingsFormAiUpdate } from '@/settings-form-ai/utils/resolveSettingsFormAiUpdate';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import {
  RunAgentMessageRole,
  RunSettingsFormAiDocument,
  type RunAgentMessageInput,
} from '~/generated-metadata/graphql';
import { getErrorMessageFromApolloError } from '~/utils/get-error-message-from-apollo-error.util';

const MAX_HISTORY_MESSAGES = 48;

export const useSettingsFormAi = () => {
  const { t } = useLingui();
  const apolloClient = useApolloClient();
  const store = useStore();
  const stopSettingsFormAiRun = useStopSettingsFormAiRun();
  const { getIcons } = useIcons();
  const activeRunAtom = useAtomComponentStateCallbackState(
    settingsFormAiActiveRunComponentState,
  );
  const integrationAtom = useAtomComponentStateCallbackState(
    settingsFormAiIntegrationComponentState,
  );
  const isRunning = isDefined(
    useAtomComponentStateValue(settingsFormAiActiveRunComponentState),
  );
  const [reply, setReply] = useState<SettingsFormAiReply | null>(null);
  const [history, setHistory] = useState<RunAgentMessageInput[]>([]);

  const isActiveRun = (run: SettingsFormAiRun) =>
    store.get(activeRunAtom) === run;

  const finishRun = ({
    run,
    runReply,
  }: {
    run: SettingsFormAiRun;
    runReply: Omit<SettingsFormAiReply, 'runId' | 'isStopped'>;
  }) => {
    if (!isActiveRun(run)) {
      return;
    }

    store.set(activeRunAtom, null);
    setReply({ ...runReply, runId: run.runId, isStopped: false });
  };

  const sendMessage = async (text: string) => {
    const integration = store.get(integrationAtom);
    const content = text.trim();

    if (
      !isDefined(integration) ||
      isDefined(store.get(activeRunAtom)) ||
      !isNonEmptyString(content)
    ) {
      return;
    }

    const {
      formType,
      editableFields,
      values,
      validationErrors,
      context,
      isAutoSaved,
    } = integration;
    const userMessage = { role: RunAgentMessageRole.user, content };
    const run: SettingsFormAiRun = {
      runId: v4(),
      abortController: new AbortController(),
      valuesKnownToAssistant: values,
    };

    store.set(activeRunAtom, run);

    try {
      const { data } = await apolloClient.mutate({
        mutation: RunSettingsFormAiDocument,
        variables: {
          input: {
            runId: run.runId,
            formType,
            messages: [...history.slice(-MAX_HISTORY_MESSAGES), userMessage],
            form: {
              editableFields,
              values,
              validationErrors,
              context,
              isAutoSaved,
            },
            modelId: getAiChatModelIdForRequest(store),
          },
        },
        context: { fetchOptions: { signal: run.abortController.signal } },
      });
      if (!isActiveRun(run)) {
        return;
      }

      const result = data?.runSettingsFormAi;

      if (!isDefined(result)) {
        finishRun({
          run,
          runReply: {
            text: '',
            fieldUpdates: [],
            error: t`The assistant could not answer.`,
          },
        });

        return;
      }

      const currentIntegration = store.get(integrationAtom) ?? integration;
      const iconNames = Object.keys(getIcons());
      const { appliedValues, outcomes } = resolveSettingsFormAiUpdate({
        update: result.formUpdate,
        editableFields: currentIntegration.editableFields,
        currentValues: currentIntegration.values,
        valuesKnownToAssistant: run.valuesKnownToAssistant,
        resolveIconName: (requestedIconName) =>
          findClosestIconName({ requestedIconName, iconNames }),
      });

      if (Object.keys(appliedValues).length > 0) {
        currentIntegration.onUpdate(appliedValues);
      }

      const replyText = result.text?.trim() ?? '';
      const assistantContent = [
        replyText,
        describeSettingsFormAiFieldUpdates(outcomes),
      ]
        .filter(isNonEmptyString)
        .join('\n\n');

      if (isNonEmptyString(assistantContent)) {
        setHistory((currentHistory) => [
          ...currentHistory,
          userMessage,
          { role: RunAgentMessageRole.assistant, content: assistantContent },
        ]);
      }

      finishRun({
        run,
        runReply: {
          text: replyText,
          fieldUpdates: outcomes,
          error: result.success
            ? null
            : (result.error ?? t`The assistant could not answer.`),
        },
      });
    } catch (error) {
      finishRun({
        run,
        runReply: {
          text: '',
          fieldUpdates: [],
          error: isErrorLike(error)
            ? getErrorMessageFromApolloError(error)
            : t`The assistant could not answer.`,
        },
      });
    }
  };

  const stop = () => {
    const run = stopSettingsFormAiRun();

    if (!isDefined(run)) {
      return;
    }

    setReply({
      runId: run.runId,
      text: '',
      fieldUpdates: [],
      error: null,
      isStopped: true,
    });
  };

  return {
    reply,
    isRunning,
    sendMessage,
    stop,
  };
};
