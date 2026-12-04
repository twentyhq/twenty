import { type createStore } from 'jotai';

import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';

export const hasAiChatComposerFailedUploads = ({
  store,
  threadId,
}: {
  store: ReturnType<typeof createStore>;
  threadId: string;
}) =>
  store
    .get(aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }))
    .some((localFile) => localFile.hasUploadFailed);
