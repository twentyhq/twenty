import { type createStore } from 'jotai';

import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';

export const hasAiChatComposerLocalFileWithStatus = ({
  store,
  threadId,
  status,
}: {
  store: ReturnType<typeof createStore>;
  threadId: string;
  status: AiChatComposerLocalFile['status'];
}) =>
  store
    .get(aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }))
    .some((localFile) => localFile.status === status);
