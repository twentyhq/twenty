import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { getAiChatThreadPreviewText } from '@/ai-chat/threads/utils/getAiChatThreadPreviewText';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { isActiveFieldMetadataItem } from '@/object-metadata/utils/isActiveFieldMetadataItem';
import { useTextFieldDisplay } from '@/object-record/record-field/ui/meta-types/hooks/useTextFieldDisplay';
import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { TextDisplay } from '@/ui/field/display/components/TextDisplay/TextDisplay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type InboxThreadLastMessageProps = {
  coreRecordId: string | null | undefined;
};

export const InboxThreadLastMessage = ({
  coreRecordId: lastMessageSenderWorkspaceMemberId,
}: InboxThreadLastMessageProps) => {
  const { fieldValue, displayedMaxRows } = useTextFieldDisplay();
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const recordIndex = useRecordIndexContextOrUndefined();
  const senderField = recordIndex?.objectMetadataItem.readableFields.find(
    ({ name }) => name === 'lastMessageSenderWorkspaceMemberId',
  );
  const shouldShowSenderInline =
    !isDefined(recordIndex) ||
    (isDefined(senderField) &&
      isActiveFieldMetadataItem({ fieldMetadata: senderField }) &&
      !recordIndex.recordFieldByFieldMetadataItemId[senderField.id]?.isVisible);

  const previewText = getAiChatThreadPreviewText({
    thread: {
      lastMessageText: fieldValue,
      lastMessageSenderWorkspaceMemberId: shouldShowSenderInline
        ? lastMessageSenderWorkspaceMemberId
        : null,
    },
    workspaceMembers: currentWorkspaceMembers,
    currentWorkspaceMemberId: currentWorkspaceMember?.id,
    assistantDisplayName,
  });

  if (!isNonEmptyString(previewText)) {
    return null;
  }

  return <TextDisplay text={previewText} displayedMaxRows={displayedMaxRows} />;
};
