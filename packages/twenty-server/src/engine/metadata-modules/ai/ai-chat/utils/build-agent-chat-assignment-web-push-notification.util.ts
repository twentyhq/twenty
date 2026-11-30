import { type I18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  getAgentChatThreadDisplayLabel,
  getAgentChatWebPushNotificationTag,
} from 'twenty-shared/ai';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type WebPushNotification } from 'src/engine/core-modules/web-push/types/web-push-notification.type';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export const buildAgentChatAssignmentWebPushNotification = ({
  i18n,
  thread,
  recipientWorkspaceMemberId,
  assignerWorkspaceMemberId,
  workspaceMemberById,
  isPreviewEnabled,
}: {
  i18n: I18n;
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    | 'id'
    | 'title'
    | 'conversationType'
    | 'directMessageFirstWorkspaceMemberId'
    | 'directMessageSecondWorkspaceMemberId'
  >;
  recipientWorkspaceMemberId: string;
  assignerWorkspaceMemberId: string | null;
  workspaceMemberById: Partial<
    Record<
      string,
      Pick<WorkspaceMemberWorkspaceEntity, 'id' | 'name' | 'userEmail'>
    >
  >;
  isPreviewEnabled: boolean;
}): Omit<WebPushNotification, 'renotify' | 'badgeCount'> => {
  const url = getAppPath(AppPath.AiChatInbox, { threadId: thread.id });
  const tag = getAgentChatWebPushNotificationTag(thread.id);
  const assignedToYouLabel = i18n._(msg`Assigned to you`);

  if (!isPreviewEnabled) {
    return { title: assignedToYouLabel, body: '', url, tag };
  }

  const threadLabel = getAgentChatThreadDisplayLabel({
    thread,
    currentWorkspaceMemberId: recipientWorkspaceMemberId,
    workspaceMembers: Object.values(workspaceMemberById).filter(isDefined),
    fallbackLabel: i18n._(msg`New chat`),
    formerMemberLabel: i18n._(msg`Former member`),
  });
  const assigner = isDefined(assignerWorkspaceMemberId)
    ? workspaceMemberById[assignerWorkspaceMemberId]
    : undefined;
  const assignerName = isDefined(assigner)
    ? getWorkspaceMemberNameOrEmail(assigner)
    : null;

  return {
    title: isDefined(assignerName)
      ? i18n._(msg`${assignerName} assigned you`)
      : assignedToYouLabel,
    body: threadLabel,
    url,
    tag,
  };
};
