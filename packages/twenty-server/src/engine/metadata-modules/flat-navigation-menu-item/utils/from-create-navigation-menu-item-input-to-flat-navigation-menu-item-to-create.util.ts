import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { type FlatNavigationMenuItemMaps } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type CreateNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/create-navigation-menu-item.input';
import { NAVIGATION_MENU_ITEM_GRAPHQL_TYPE } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-graphql-type.enum';
import { resolveNavigationMenuItemInboxChannelIdOrThrow } from 'src/engine/metadata-modules/navigation-menu-item/utils/resolve-navigation-menu-item-inbox-channel-id-or-throw.util';

export const fromCreateNavigationMenuItemInputToFlatNavigationMenuItemToCreate =
  ({
    createNavigationMenuItemInput,
    workspaceId,
    flatApplication,
    flatNavigationMenuItemMaps,
    flatObjectMetadataMaps,
    flatViewMaps,
    flatPageLayoutMaps,
    flatAgentChatChannelMaps,
    flatWorkflowMaps,
    flatAgentMaps,
  }: {
    createNavigationMenuItemInput: CreateNavigationMenuItemInput;
    workspaceId: string;
    flatApplication: FlatApplication;
    flatNavigationMenuItemMaps: FlatNavigationMenuItemMaps;
  } & Pick<
    AllFlatEntityMaps,
    | 'flatObjectMetadataMaps'
    | 'flatViewMaps'
    | 'flatPageLayoutMaps'
    | 'flatAgentChatChannelMaps'
    | 'flatWorkflowMaps'
    | 'flatAgentMaps'
  >): FlatNavigationMenuItem => {
    const id = createNavigationMenuItemInput.id ?? uuidv4();
    const now = new Date().toISOString();
    const inboxChannelId = resolveNavigationMenuItemInboxChannelIdOrThrow(
      createNavigationMenuItemInput,
    );

    let position = createNavigationMenuItemInput.position;

    if (!isDefined(position)) {
      const userWorkspaceIdKey =
        createNavigationMenuItemInput.userWorkspaceId ?? 'null';
      const parentIdKey = createNavigationMenuItemInput.parentId ?? 'null';

      const existingItems =
        flatNavigationMenuItemMaps.byUserWorkspaceIdAndParentId[
          userWorkspaceIdKey
        ]?.[parentIdKey] ?? [];

      const maxPosition = existingItems.reduce(
        (max, item) => Math.max(max, item.position),
        0,
      );

      position = maxPosition + 1;
    }

    const {
      targetObjectMetadataUniversalIdentifier,
      viewUniversalIdentifier,
      parentUniversalIdentifier,
      pageLayoutUniversalIdentifier,
      agentChatChannelUniversalIdentifier,
      workflowUniversalIdentifier,
      agentUniversalIdentifier,
    } = resolveEntityRelationUniversalIdentifiers({
      metadataName: 'navigationMenuItem',
      foreignKeyValues: {
        targetObjectMetadataId:
          createNavigationMenuItemInput.targetObjectMetadataId,
        viewId: createNavigationMenuItemInput.viewId,
        parentId: createNavigationMenuItemInput.parentId,
        pageLayoutId: createNavigationMenuItemInput.pageLayoutId,
        agentChatChannelId: inboxChannelId,
        workflowId: createNavigationMenuItemInput.workflowId,
        agentId: createNavigationMenuItemInput.agentId,
      },
      flatEntityMaps: {
        flatObjectMetadataMaps,
        flatViewMaps,
        flatNavigationMenuItemMaps,
        flatPageLayoutMaps,
        flatAgentChatChannelMaps,
        flatWorkflowMaps,
        flatAgentMaps,
      },
    });

    return {
      id,
      type:
        createNavigationMenuItemInput.type ===
        NAVIGATION_MENU_ITEM_GRAPHQL_TYPE.INBOX_CHANNEL
          ? NavigationMenuItemType.AGENT_CHAT_CHANNEL
          : createNavigationMenuItemInput.type,
      universalIdentifier: id,
      userWorkspaceId: createNavigationMenuItemInput.userWorkspaceId ?? null,
      targetRecordId: createNavigationMenuItemInput.targetRecordId ?? null,
      targetObjectMetadataId:
        createNavigationMenuItemInput.targetObjectMetadataId ?? null,
      targetObjectMetadataUniversalIdentifier,
      viewId: createNavigationMenuItemInput.viewId ?? null,
      viewUniversalIdentifier,
      parentId: createNavigationMenuItemInput.parentId ?? null,
      parentUniversalIdentifier,
      pageLayoutId: createNavigationMenuItemInput.pageLayoutId ?? null,
      pageLayoutUniversalIdentifier,
      agentChatChannelId: inboxChannelId,
      agentChatChannelUniversalIdentifier,
      workflowId: createNavigationMenuItemInput.workflowId ?? null,
      workflowUniversalIdentifier,
      agentId: createNavigationMenuItemInput.agentId ?? null,
      agentUniversalIdentifier,
      name: createNavigationMenuItemInput.name ?? null,
      link: createNavigationMenuItemInput.link ?? null,
      nativePageKey: createNavigationMenuItemInput.nativePageKey ?? null,
      builtInSectionKey:
        createNavigationMenuItemInput.builtInSectionKey ?? null,
      visibleItemLimit: createNavigationMenuItemInput.visibleItemLimit ?? null,
      conditionalAvailability:
        createNavigationMenuItemInput.conditionalAvailability ?? null,
      icon: createNavigationMenuItemInput.icon ?? null,
      color: createNavigationMenuItemInput.color ?? null,
      position,
      workspaceId,
      applicationId: flatApplication.id,
      applicationUniversalIdentifier: flatApplication.universalIdentifier,
      isActive: true,
      overrides: null,
      createdAt: now,
      updatedAt: now,
    };
  };
