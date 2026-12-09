import { type I18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  AgentChatThreadConversationType,
  getAgentChatThreadDisplayLabel,
  getAgentChatReferencePreviewText,
  getAgentChatWebPushNotificationTag,
  type InboxPreferenceKey,
} from 'twenty-shared/ai';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type WebPushNotification } from 'src/engine/core-modules/web-push/types/web-push-notification.type';
import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export const buildAgentChatWebPushNotification = ({
  i18n,
  thread,
  recipientWorkspaceMemberId,
  workspaceMemberById,
  isPreviewEnabled,
  assistantDisplayName,
  preferenceKey,
  event,
}: {
  i18n: I18n;
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    | 'id'
    | 'title'
    | 'conversationType'
    | 'directMessageFirstWorkspaceMemberId'
    | 'directMessageSecondWorkspaceMemberId'
    | 'lastMessageText'
    | 'lastMessageSenderWorkspaceMemberId'
  >;
  recipientWorkspaceMemberId: string;
  workspaceMemberById: Partial<
    Record<
      string,
      Pick<WorkspaceMemberWorkspaceEntity, 'id' | 'name' | 'userEmail'>
    >
  >;
  isPreviewEnabled: boolean;
  assistantDisplayName: string;
  preferenceKey: InboxPreferenceKey;
  event: AgentChatWebPushEvent;
}): Omit<WebPushNotification, 'renotify' | 'badgeCount'> => {
  const url = getAppPath(AppPath.AiChatInbox, { threadId: thread.id });
  const tag = getAgentChatWebPushNotificationTag(thread.id);
  const newMessageLabel = i18n._(msg`New message`);
  const inputNeededLabel = i18n._(msg`Needs your input`);
  const getHiddenPreviewTitle = () => {
    if (preferenceKey === 'ASSIGNED_INPUT') {
      return inputNeededLabel;
    }

    return preferenceKey === 'ASSIGNED' && event.kind === 'ASSIGNMENT'
      ? i18n._(msg`Assigned to you`)
      : newMessageLabel;
  };

  if (!isPreviewEnabled) {
    return { title: getHiddenPreviewTitle(), body: '', url, tag };
  }

  const formerMemberName = i18n._(msg`Former member`);
  const getWorkspaceMemberName = (workspaceMemberId: string | null) => {
    const workspaceMember = isDefined(workspaceMemberId)
      ? workspaceMemberById[workspaceMemberId]
      : undefined;

    return (
      (isDefined(workspaceMember)
        ? getWorkspaceMemberNameOrEmail(workspaceMember)
        : null) ?? formerMemberName
    );
  };
  const threadLabel = getAgentChatThreadDisplayLabel({
    thread,
    currentWorkspaceMemberId: recipientWorkspaceMemberId,
    workspaceMembers: Object.values(workspaceMemberById).filter(isDefined),
    fallbackLabel: i18n._(msg`New chat`),
    formerMemberLabel: formerMemberName,
  });

  if (preferenceKey === 'ASSIGNED' && event.kind === 'ASSIGNMENT') {
    const assignerName = getWorkspaceMemberName(
      event.assignerWorkspaceMemberId,
    );

    return {
      title: i18n._(msg`${assignerName} assigned you`),
      body: threadLabel,
      url,
      tag,
    };
  }

  const senderWorkspaceMemberId = thread.lastMessageSenderWorkspaceMemberId;
  const senderName = getWorkspaceMemberName(senderWorkspaceMemberId);
  const messagePreviewText = getAgentChatReferencePreviewText({
    text: thread.lastMessageText ?? '',
    assistantDisplayName,
  });
  const body = isNonEmptyString(messagePreviewText)
    ? messagePreviewText
    : newMessageLabel;
  const getTitle = () => {
    if (preferenceKey === 'ASSIGNED_INPUT') {
      return inputNeededLabel;
    }

    if (preferenceKey === 'MENTION') {
      return i18n._(msg`You have been mentioned`);
    }

    if (
      thread.conversationType ===
        AgentChatThreadConversationType.DIRECT_MESSAGE ||
      !isDefined(senderWorkspaceMemberId)
    ) {
      return threadLabel;
    }

    return i18n._(msg`${senderName} in ${threadLabel}`);
  };

  return { title: getTitle(), body, url, tag };
};
