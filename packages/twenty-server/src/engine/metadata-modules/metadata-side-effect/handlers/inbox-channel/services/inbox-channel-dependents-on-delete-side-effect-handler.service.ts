import { Injectable } from '@nestjs/common';

import { fromArrayToUniqueKeyRecord, isDefined } from 'twenty-shared/utils';

import { findInboxChannelFlatViews } from 'src/engine/metadata-modules/inbox-channel/utils/find-inbox-channel-flat-views.util';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class InboxChannelDependentsOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'agentChatChannel',
    name: 'agentChatChannelDependentsOnDelete',
    description:
      'When an inbox channel is deleted, delete its role access, sidebar items and views, whichever application owns them, so an application sync or uninstall leaves nothing pointing at the channel.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatInboxChannel,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'agentChatChannel'>): MetadataSideEffectResult {
    const channelUniversalIdentifier =
      universalFlatInboxChannel.universalIdentifier;
    const flatInboxChannel =
      relatedFlatEntityMaps.flatAgentChatChannelMaps.byUniversalIdentifier[
        channelUniversalIdentifier
      ];

    const channelRolesToDelete: MetadataUniversalFlatEntity<'agentChatChannelRole'>[] =
      Object.values(
        relatedFlatEntityMaps.flatAgentChatChannelRoleMaps
          .byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter(
          (channelRole) =>
            channelRole.channelUniversalIdentifier ===
            channelUniversalIdentifier,
        );

    const navigationMenuItemsToDelete: MetadataUniversalFlatEntity<'navigationMenuItem'>[] =
      Object.values(
        relatedFlatEntityMaps.flatNavigationMenuItemMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter(
          (navigationMenuItem) =>
            navigationMenuItem.agentChatChannelUniversalIdentifier ===
            channelUniversalIdentifier,
        );

    // Channel views filter on the channel id, which only the stored channel carries
    const viewsToDelete: MetadataUniversalFlatEntity<'view'>[] = isDefined(
      flatInboxChannel,
    )
      ? findInboxChannelFlatViews({
          channelId: flatInboxChannel.id,
          flatViewMaps: relatedFlatEntityMaps.flatViewMaps,
          flatViewFilterMaps: relatedFlatEntityMaps.flatViewFilterMaps,
        })
      : [];

    if (
      channelRolesToDelete.length === 0 &&
      navigationMenuItemsToDelete.length === 0 &&
      viewsToDelete.length === 0
    ) {
      return { status: 'noop' };
    }

    return {
      status: 'success',
      operations: {
        agentChatChannelRole: {
          flatEntityToDelete: fromArrayToUniqueKeyRecord({
            array: channelRolesToDelete,
            uniqueKey: 'universalIdentifier',
          }),
        },
        navigationMenuItem: {
          flatEntityToDelete: fromArrayToUniqueKeyRecord({
            array: navigationMenuItemsToDelete,
            uniqueKey: 'universalIdentifier',
          }),
        },
        view: {
          flatEntityToDelete: fromArrayToUniqueKeyRecord({
            array: viewsToDelete,
            uniqueKey: 'universalIdentifier',
          }),
        },
      },
    };
  }
}
