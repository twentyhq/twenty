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
import { settingsFormAiActiveRunIdComponentState } from '@/settings-form-ai/states/settingsFormAiActiveRunIdComponentState';
import { settingsFormAiIntegrationComponentState } from '@/settings-form-ai/states/settingsFormAiIntegrationComponentState';
import { type SettingsFormAiReply } from '@/settings-form-ai/types/SettingsFormAiReply';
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

export const useSettingsFormAi = ({
  onAnswered,
}: {
  onAnswered: () => void;
}) => {
  const { t } = useLingui();
  const apolloClient = useApolloClient();
  const store = useStore();
  const stopSettingsFormAiRun = useStopSettingsFormAiRun();
  const { getIcons } = useIcons();
  const activeRunIdAtom = useAtomComponentStateCallbackState(
    settingsFormAiActiveRunIdComponentState,
  );
  const integrationAtom = useAtomComponentStateCallbackState(
    settingsFormAiIntegrationComponentState,
  );
  const isRunning = isDefined(
    useAtomComponentStateValue(settingsFormAiActiveRunIdComponentState),
  );
  const [reply, setReply] = useState<SettingsFormAiReply | null>(null);
  const [history, setHistory] = useState<RunAgentMessageInput[]>([]);

  const sendMessage = async (text: string) => {
    const integration = store.get(integrationAtom);
    const content = text.trim();

    if (
      !isDefined(integration) ||
      isDefined(store.get(activeRunIdAtom)) ||
      !isNonEmptyString(content)
    ) {
      return;
    }

    const { formType, editableFields, values, validationErrors, context } =
      integration;
    const userMessage = { role: RunAgentMessageRole.user, content };
    const runId = v4();

    const isRunActive = () => store.get(activeRunIdAtom) === runId;

    const finishRun = (
      runReply: Pick<SettingsFormAiReply, 'text' | 'fieldUpdates' | 'error'>,
    ) => {
      store.set(activeRunIdAtom, null);
      setReply({ ...runReply, runId, isStopped: false });
    };

    store.set(activeRunIdAtom, runId);

    try {
      const { data } = await apolloClient.mutate({
        mutation: RunSettingsFormAiDocument,
        variables: {
          input: {
            runId,
            formType,
            messages: [...history.slice(-MAX_HISTORY_MESSAGES), userMessage],
            form: { editableFields, values, validationErrors, context },
            modelId: getAiChatModelIdForRequest(store),
          },
        },
        context: { skipRetry: true },
      });

      if (!isRunActive()) {
        return;
      }

      const result = data?.runSettingsFormAi;
      const currentIntegration = store.get(integrationAtom) ?? integration;
      const iconNames = Object.keys(getIcons());
      const { appliedValues, outcomes } = resolveSettingsFormAiUpdate({
        update: result?.formUpdate ?? {},
        editableFields: currentIntegration.editableFields,
        currentValues: currentIntegration.values,
        valuesKnownToAssistant: values,
        resolveIconName: (requestedIconName) =>
          findClosestIconName({ requestedIconName, iconNames }),
        isValueAccepted: currentIntegration.isValueAccepted,
      });

      if (Object.keys(appliedValues).length > 0) {
        currentIntegration.onUpdate(appliedValues);
      }

      const replyText = result?.text?.trim() ?? '';
      const assistantContent = [
        replyText,
        describeSettingsFormAiFieldUpdates(outcomes),
      ]
        .filter(isNonEmptyString)
        .join('\n\n');
      const isAnswered =
        result?.success === true && isNonEmptyString(assistantContent);

      if (isAnswered) {
        onAnswered();
        setHistory((currentHistory) => [
          ...currentHistory,
          userMessage,
          { role: RunAgentMessageRole.assistant, content: assistantContent },
        ]);
      }

      finishRun({
        text: replyText,
        fieldUpdates: outcomes,
        error: isAnswered
          ? null
          : (result?.error ?? t`The assistant could not answer.`),
      });
    } catch (error) {
      if (!isRunActive()) {
        return;
      }

      finishRun({
        text: '',
        fieldUpdates: [],
        error: isErrorLike(error)
          ? getErrorMessageFromApolloError(error)
          : t`The assistant could not answer.`,
      });
    }
  };

  const stop = () => {
    const runId = stopSettingsFormAiRun();

    if (!isDefined(runId)) {
      return;
    }

    setReply({
      runId,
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
