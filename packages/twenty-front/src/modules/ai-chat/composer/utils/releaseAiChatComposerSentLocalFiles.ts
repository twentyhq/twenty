import { type createStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';
import { revokeFileObjectUrl } from '@/chat/utils/revokeFileObjectUrl';

export const releaseAiChatComposerSentLocalFiles = ({
  store,
  threadId,
  attachments,
}: {
  store: ReturnType<typeof createStore>;
  threadId: string;
  attachments: AiChatFileUIPart[];
}) => {
  const sentFileIds = attachments.map((attachment) => attachment.fileId);
  const localFilesAtom = aiChatComposerLocalFilesFamilyState.atomFamily({
    threadId,
  });

  store
    .get(localFilesAtom)
    .filter(
      (localFile) =>
        isDefined(localFile.fileId) && sentFileIds.includes(localFile.fileId),
    )
    .forEach((localFile) => revokeFileObjectUrl(localFile.file));

  store.set(localFilesAtom, (previousLocalFiles) =>
    previousLocalFiles.filter(
      (localFile) =>
        !isDefined(localFile.fileId) || !sentFileIds.includes(localFile.fileId),
    ),
  );
};
