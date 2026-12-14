import { type createStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';

export const removeAiChatComposerSentLocalFiles = ({
  store,
  threadId,
  attachments,
}: {
  store: ReturnType<typeof createStore>;
  threadId: string;
  attachments: Pick<AiChatFileUIPart, 'fileId'>[];
}) => {
  const sentFileIds = attachments.map((attachment) => attachment.fileId);
  const localFilesAtom = aiChatComposerLocalFilesFamilyState.atomFamily({
    threadId,
  });

  store.set(localFilesAtom, (previousLocalFiles) =>
    previousLocalFiles.filter(
      (localFile) =>
        !isDefined(localFile.fileId) || !sentFileIds.includes(localFile.fileId),
    ),
  );
};
