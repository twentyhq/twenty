import { useCallback, useMemo, useState } from 'react';

import { CustomResolverFetchMoreLoader } from '@/activities/components/CustomResolverFetchMoreLoader';
import { EmailThreadMessage } from '@/activities/emails/components/EmailThreadMessage';
import { useComposerDraft } from '@/activities/emails/hooks/useComposerDraft';
import { useForwardEmailCommandMenuItem } from '@/activities/emails/hooks/useForwardEmailCommandMenuItem';
import { useReplyContext } from '@/activities/emails/hooks/useReplyContext';
import { type EmailDraftPrefill } from '@/activities/emails/types/EmailDraftPrefill';
import { type EmailReplyMode } from '@/activities/emails/types/EmailReplyMode';
import { type EmailThreadMessageWithSender } from '@/activities/emails/types/EmailThreadMessageWithSender';
import { emailComposerDraftFamilyState } from '@/activities/emails/states/emailComposerDraftFamilyState';
import { getEmailDraftPrefillFromMessage } from '@/activities/emails/utils/getEmailDraftPrefillFromMessage';
import { WidgetRelationsHeader } from '@/page-layout/widgets/components/WidgetRelationsHeader';
import { EmailThreadComposer } from '@/page-layout/widgets/email-thread/components/EmailThreadComposer';
import { EmailThreadComposerCommandMenuItemsEffect } from '@/page-layout/widgets/email-thread/components/EmailThreadComposerCommandMenuItemsEffect';
import { EmailThreadIntermediaryMessages } from '@/page-layout/widgets/email-thread/components/EmailThreadIntermediaryMessages';
import { getAppReplyTarget } from '@/activities/emails/utils/getAppReplyTarget';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import {
  StyledWidgetContentContainer,
  StyledWidgetScrollContainer,
} from '@/ui/layout/components/WidgetContentContainer';
import { useTargetRecord } from '@/ui/layout/contexts/useTargetRecord';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

type EmailThreadWidgetContentProps = {
  messages: EmailThreadMessageWithSender[];
  lastMessage: EmailThreadMessageWithSender;
  loading: boolean;
  onFetchMoreMessages: () => void;
  messageChannelId: string | null;
};

export const EmailThreadWidgetContent = ({
  messages,
  lastMessage,
  loading,
  onFetchMoreMessages,
  messageChannelId,
}: EmailThreadWidgetContentProps) => {
  const targetRecord = useTargetRecord();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';

  const replyContext = useReplyContext(targetRecord.id);

  const [composerIntent, setComposerIntent] = useState<
    'opened' | 'closed' | null
  >(null);
  const [clickedDraftPrefill, setClickedDraftPrefill] =
    useState<EmailDraftPrefill | null>(null);
  const [replyMode, setReplyMode] = useState<EmailReplyMode>('reply');
  const [previousTargetRecordId, setPreviousTargetRecordId] = useState(
    targetRecord.id,
  );

  if (previousTargetRecordId !== targetRecord.id) {
    setPreviousTargetRecordId(targetRecord.id);
    setComposerIntent(null);
    setClickedDraftPrefill(null);
    setReplyMode('reply');
  }

  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const emailComposerDraftKey = isDefined(currentWorkspaceMember)
    ? `${currentWorkspaceMember.id}:${targetRecord.id}`
    : undefined;

  const [emailComposerDraft] = useComposerDraft({
    draftFamilyState: emailComposerDraftFamilyState,
    draftKey: emailComposerDraftKey,
    defaultDraft: null,
  });

  const handleComposerOpen = useCallback((nextReplyMode: EmailReplyMode) => {
    setComposerIntent('opened');
    setReplyMode(nextReplyMode);
  }, []);

  const handleComposerClose = useCallback(() => {
    setComposerIntent('closed');
    setReplyMode('reply');
    setClickedDraftPrefill(null);
  }, []);

  const handleDraftClick = useCallback(
    (message: EmailThreadMessageWithSender) => {
      setClickedDraftPrefill(getEmailDraftPrefillFromMessage(message));
      setComposerIntent('opened');
    },
    [],
  );

  const canReply = isDefined(replyContext) && !replyContext.loading;

  const forwardCommandMenuItem = useForwardEmailCommandMenuItem({
    messages,
    threadConnectedAccountId: canReply ? replyContext.connectedAccountId : null,
  });

  const forwardOnlyCommandMenuItems = useMemo(
    () => (isDefined(forwardCommandMenuItem) ? [forwardCommandMenuItem] : []),
    [forwardCommandMenuItem],
  );

  const appReplyTarget = getAppReplyTarget({
    replyContext,
    messageChannelId,
    messageThreadId: targetRecord.id,
  });

  const messagesCount = messages.length;
  const is5OrMoreMessages = messagesCount >= 5;
  const firstMessages = messages.slice(
    0,
    is5OrMoreMessages ? 2 : messagesCount - 1,
  );
  const intermediaryMessages = is5OrMoreMessages
    ? messages.slice(2, messagesCount - 1)
    : [];

  const trailingDraft = lastMessage.isDraft ? lastMessage : undefined;
  const draftPrefill =
    clickedDraftPrefill ??
    (isDefined(trailingDraft)
      ? getEmailDraftPrefillFromMessage(trailingDraft)
      : null);
  const isComposerOpen =
    composerIntent === 'opened' ||
    (composerIntent === null &&
      (isDefined(trailingDraft) || isDefined(emailComposerDraft)));

  return (
    <StyledWidgetContentContainer>
      <WidgetRelationsHeader />
      <StyledWidgetScrollContainer>
        {firstMessages.map((message) => (
          <EmailThreadMessage
            key={message.id}
            message={message}
            onDraftClick={handleDraftClick}
          />
        ))}
        <EmailThreadIntermediaryMessages
          messages={intermediaryMessages}
          onDraftClick={handleDraftClick}
        />
        <EmailThreadMessage
          key={lastMessage.id}
          message={lastMessage}
          isExpanded
          hideBottomBorder
          onDraftClick={handleDraftClick}
        />
        <CustomResolverFetchMoreLoader
          loading={loading}
          onLastRowVisible={onFetchMoreMessages}
        />
      </StyledWidgetScrollContainer>
      {canReply ? (
        <EmailThreadComposer
          key={`${draftPrefill?.messageId ?? targetRecord.id}-${replyMode}`}
          replyContext={replyContext}
          isInSidePanel={isInSidePanel}
          isComposerOpen={isComposerOpen}
          shouldAutoFocusBody={composerIntent === 'opened'}
          onComposerOpen={handleComposerOpen}
          onComposerClose={handleComposerClose}
          replyMode={replyMode}
          draftPrefill={draftPrefill}
          draftKey={isDefined(draftPrefill) ? undefined : emailComposerDraftKey}
          appReplyTarget={appReplyTarget}
          forwardCommandMenuItem={forwardCommandMenuItem}
        />
      ) : (
        isDefined(forwardCommandMenuItem) && (
          <EmailThreadComposerCommandMenuItemsEffect
            commandMenuItems={forwardOnlyCommandMenuItems}
            isInSidePanel={isInSidePanel}
          />
        )
      )}
    </StyledWidgetContentContainer>
  );
};
