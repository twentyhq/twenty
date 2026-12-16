import { useStore } from 'jotai';

import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { isOnChannelInboxViewComponentSelector } from '@/inbox/states/selectors/isOnChannelInboxViewComponentSelector';
import { getInboxThreadSelectionOrThrow } from '@/ai-chat/threads/utils/getInboxThreadSelectionOrThrow';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import {
  type AgentChatInboxAction,
  AgentChatInboxActionTarget,
} from '~/generated-metadata/graphql';

type InboxThreadInboxCommandProps = {
  action: AgentChatInboxAction | 'assign';
};

export const InboxThreadInboxCommand = ({
  action,
}: InboxThreadInboxCommandProps) => {
  const commandContext = useHeadlessCommandContextApi();
  const store = useStore();

  const isOnChannelInboxViewState = useAtomComponentSelectorCallbackState(
    isOnChannelInboxViewComponentSelector,
    commandContext.contextStoreInstanceId,
  );

  const { executeAiChatThreadStatusAction } =
    useExecuteAiChatThreadStatusAction();

  const handleExecute = () =>
    executeAiChatThreadStatusAction({
      action,
      selection: getInboxThreadSelectionOrThrow({ store, commandContext }),
      target: store.get(isOnChannelInboxViewState)
        ? AgentChatInboxActionTarget.CHANNEL
        : AgentChatInboxActionTarget.PERSONAL,
    });

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};
