import { t } from '@lingui/core/macro';
import {
  type CreateNavigationMenuItemInput,
  type NavigationMenuItem,
  NavigationMenuItemType,
} from '~/generated-metadata/graphql';
import { isDefined } from 'twenty-shared/utils';

import { getLinkNavigationMenuItemComputedLink } from '@/navigation-menu-item/common/utils/getLinkNavigationMenuItemComputedLink';
import { isNavigationMenuItemContainer } from '@/navigation-menu-item/common/utils/isNavigationMenuItemContainer';
import { isNavigationMenuItemLink } from '@/navigation-menu-item/common/utils/isNavigationMenuItemLink';
import { isNavigationMenuItemObject } from '@/navigation-menu-item/common/utils/isNavigationMenuItemObject';

export const buildCreateNavigationMenuItemInput = ({
  draftItem,
  resolveFolderId,
}: {
  draftItem: Pick<
    NavigationMenuItem,
    Exclude<keyof CreateNavigationMenuItemInput, 'userWorkspaceId'>
  >;
  resolveFolderId: (draftFolderId: string) => string;
}): CreateNavigationMenuItemInput => {
  const input: CreateNavigationMenuItemInput = {
    id: draftItem.id,
    type: draftItem.type,
    position: draftItem.position,
  };

  if (isNavigationMenuItemContainer(draftItem)) {
    input.name = draftItem.name ?? undefined;
    input.icon = draftItem.icon ?? null;
    input.builtInSectionKey = draftItem.builtInSectionKey ?? undefined;
    input.visibleItemLimit = draftItem.visibleItemLimit ?? undefined;
  } else if (isNavigationMenuItemLink(draftItem)) {
    input.name = draftItem.name ?? t`Link`;
    const linkUrl = (draftItem.link ?? '').trim();
    input.link = linkUrl
      ? getLinkNavigationMenuItemComputedLink({ link: linkUrl })
      : undefined;
  } else if (isNavigationMenuItemObject(draftItem)) {
    input.targetObjectMetadataId =
      draftItem.targetObjectMetadataId ?? undefined;
  } else if (isDefined(draftItem.nativePageKey)) {
    input.nativePageKey = draftItem.nativePageKey;
    input.name = draftItem.name ?? undefined;
  } else if (isDefined(draftItem.pageLayoutId)) {
    input.pageLayoutId = draftItem.pageLayoutId;
    input.name = draftItem.name ?? undefined;
    input.icon = draftItem.icon ?? null;
  } else if (isDefined(draftItem.viewId)) {
    input.viewId = draftItem.viewId;
  } else if (isDefined(draftItem.targetRecordId)) {
    input.targetRecordId = draftItem.targetRecordId;
    input.targetObjectMetadataId =
      draftItem.targetObjectMetadataId ?? undefined;
  } else if (isDefined(draftItem.workflowId)) {
    input.workflowId = draftItem.workflowId;
    input.name = draftItem.name ?? undefined;
  } else if (isDefined(draftItem.agentId)) {
    input.agentId = draftItem.agentId;
    input.name = draftItem.name ?? undefined;
  }

  const isInboxChannel =
    draftItem.type === NavigationMenuItemType.INBOX_CHANNEL ||
    draftItem.type === NavigationMenuItemType.AGENT_CHAT_CHANNEL;

  if (isInboxChannel) {
    input.inboxChannelId =
      draftItem.inboxChannelId ?? draftItem.agentChatChannelId;
  }

  if (isDefined(draftItem.parentId)) {
    input.parentId = resolveFolderId(draftItem.parentId);
  }

  if (isDefined(draftItem.color)) {
    input.color = draftItem.color;
  }

  if (isDefined(draftItem.conditionalAvailability)) {
    input.conditionalAvailability = draftItem.conditionalAvailability;
  }

  return input;
};
