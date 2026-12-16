import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-limiting-role-ids.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { InboxChannelMetadataService } from 'src/engine/metadata-modules/inbox-channel/services/inbox-channel-metadata.service';
import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { isInboxChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-channel-open-to-roles.util';
import { throwInboxChannelNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channel-not-found.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type InboxChannelCallerRoles = {
  roles: FlatRole[];
  limitingRoles: FlatRole[];
};

@Injectable()
export class InboxChannelAccessService {
  constructor(
    private readonly channelMetadataService: InboxChannelMetadataService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
  ) {}

  async findCallerAccessibleChannels(
    authContext: AgentInboxCallerAuthContext,
  ): Promise<FlatInboxChannelWithRoleIds[]> {
    const [channels, callerRoles] = await Promise.all([
      this.channelMetadataService.findChannels(authContext.workspace.id),
      this.findCallerRoles(authContext),
    ]);

    return channels.filter((channel) =>
      isInboxChannelOpenToRoles({ channel, ...callerRoles }),
    );
  }

  async assertCallerChannelAccessOrThrow({
    authContext,
    channelId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    channelId: string;
  }): Promise<FlatInboxChannelWithRoleIds> {
    const [channel, callerRoles] = await Promise.all([
      this.channelMetadataService.findChannelOrThrow({
        workspaceId: authContext.workspace.id,
        channelId,
      }),
      this.findCallerRoles(authContext),
    ]);

    if (!isInboxChannelOpenToRoles({ channel, ...callerRoles })) {
      throwInboxChannelNotFound();
    }

    return channel;
  }

  async findCallerChannelByUniversalIdentifierOrThrow({
    authContext,
    universalIdentifier,
  }: {
    authContext: AgentInboxCallerAuthContext;
    universalIdentifier: string;
  }): Promise<FlatInboxChannelWithRoleIds> {
    const { flatAgentChatChannelMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatAgentChatChannelMaps'],
      );
    const channel =
      flatAgentChatChannelMaps.byUniversalIdentifier[universalIdentifier];

    if (!isDefined(channel)) {
      return throwInboxChannelNotFound();
    }

    return this.assertCallerChannelAccessOrThrow({
      authContext,
      channelId: channel.id,
    });
  }

  async findCallerRoles(
    authContext: PermissionsAuthContext,
  ): Promise<InboxChannelCallerRoles> {
    const [principals, { flatRoleMaps }] = await Promise.all([
      this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext,
      }),
      this.workspaceCacheService.getOrRecompute(authContext.workspace.id, [
        'flatRoleMaps',
      ]),
    ]);

    if (!isDefined(principals)) {
      return { roles: [], limitingRoles: [] };
    }

    const findFlatRoles = (roleIds: string[]) =>
      roleIds.map((roleId) =>
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        }),
      );
    const limitingRoles = findFlatRoles(
      getPermissionsPrincipalsLimitingRoleIds(principals),
    );

    if (!limitingRoles.every(isDefined)) {
      return { roles: [], limitingRoles: [] };
    }

    return {
      roles: findFlatRoles(principals.mainPrincipal.roleIds).filter(isDefined),
      limitingRoles,
    };
  }
}
