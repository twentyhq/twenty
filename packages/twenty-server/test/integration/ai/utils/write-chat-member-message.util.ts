import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type InboxMemberMessagePartsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-parts.service';
import { type InboxMemberMessageWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-writer.service';
import { type InboxMemberMessage } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message.type';

export const writeChatMemberMessage = async ({
  actor,
  message,
  ...writeInput
}: Omit<
  Parameters<InboxMemberMessageWriterService['writeMemberMessage']>[0],
  'message'
> & {
  message: InboxMemberMessage;
}) => {
  const preparedMessage =
    await getAppProviderByClassName<InboxMemberMessagePartsService>(
      'InboxMemberMessagePartsService',
    ).prepareMemberMessage({ workspaceId: actor.workspaceId, message });

  return getAppProviderByClassName<InboxMemberMessageWriterService>(
    'InboxMemberMessageWriterService',
  ).writeMemberMessage({ ...writeInput, actor, message: preparedMessage });
};
