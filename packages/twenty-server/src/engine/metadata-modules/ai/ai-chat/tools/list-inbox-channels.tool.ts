import { ToolCategory } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { isApiKeyAuthContext } from 'src/engine/core-modules/auth/guards/is-api-key-auth-context.guard';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildFailedToolOutput } from 'src/engine/core-modules/tool/utils/build-failed-tool-output.util';
import { INBOX_CHANNEL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-access-policy.constant';
import { InboxChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel.service';
import { toInboxChannelToolResult } from 'src/engine/metadata-modules/ai/ai-chat/utils/to-inbox-channel-tool-result.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

const listInboxChannelsInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_inbox_channels',
  isReadOnly: true,
  category: ToolCategory.INBOX_CHANNEL,
  accessPolicy: INBOX_CHANNEL_ACCESS_POLICY,
  description: `List the inbox channels: shared spaces of the AI chat inbox that conversations are filed in. A channel is open to the roles in its roleIds and to roles that can access every channel.

Callers who can manage channels (AI settings permission) see every channel, with isAccessible telling whether they can open it themselves, and the roles they can open a channel to under assignableRoles.`,
})
export class ListInboxChannelsTool extends BaseTool<
  typeof listInboxChannelsInputSchema
> {
  readonly inputSchema = listInboxChannelsInputSchema;

  constructor(
    private readonly channelService: InboxChannelService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {
    super();
  }

  async execute({
    context: { workspaceId, authContext, actorMetadata },
  }: ToolExecuteArgs<
    typeof listInboxChannelsInputSchema
  >): Promise<ToolOutput> {
    if (
      !isDefined(authContext) ||
      (!isUserAuthContext(authContext) &&
        !isApplicationAuthContext(authContext) &&
        // An API key only gets here when it runs an agent
        !isApiKeyAuthContext(authContext))
    ) {
      return {
        success: false,
        message: 'Failed to list inbox channels',
        error:
          'Inbox channels are listed for a workspace member or an application.',
      };
    }

    try {
      const canManageChannels =
        await this.settingPermissionsService.hasPermissionFlag({
          authContext,
          permissionFlag: PermissionFlagType.AI_SETTINGS,
        });
      // Roles are settings data, which an application token acting for no member is refused
      const canListAssignableRoles =
        canManageChannels &&
        (isUserAuthContext(authContext) ||
          isDefined(actorMetadata?.workspaceMemberId));
      const channels = await this.channelService.findChannels({
        authContext,
        canManageChannels,
      });

      return {
        success: true,
        message: `Found ${channels.length} inbox channel(s)`,
        result: {
          channels: channels.map((channel) => ({
            ...toInboxChannelToolResult(channel),
            isAccessible: channel.isAccessible,
          })),
          ...(canListAssignableRoles
            ? {
                assignableRoles:
                  await this.channelService.findAssignableRoles(workspaceId),
              }
            : {}),
        },
      };
    } catch (error) {
      return buildFailedToolOutput({
        failureMessage: 'Failed to list inbox channels',
        error,
      });
    }
  }
}
