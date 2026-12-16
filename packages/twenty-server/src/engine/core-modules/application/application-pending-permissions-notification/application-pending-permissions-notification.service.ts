import { Injectable, Logger } from '@nestjs/common';

import { PROPOSE_TOOL_CALL_TOOL_NAME } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { type ApplicationPermissionsPendingEvent } from 'src/engine/core-modules/application/application-pending-permissions-notification/types/application-permissions-pending-event.type';
import { APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME } from 'src/engine/core-modules/application/application-tools/tools/approve-application-permissions.tool';
import { buildPendingPermissionsNoticeText } from 'src/engine/core-modules/application/application-pending-permissions-notification/utils/build-pending-permissions-notice-text.util';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { findWorkspaceMemberIdsWithPermissionFlags } from 'src/engine/core-modules/application/utils/find-workspace-member-ids-with-permission-flags.util';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { resolveProposedToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/resolve-proposed-tool-call.util';
import { AgentInboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';

const PENDING_PERMISSIONS_THREAD_KEY = 'pending-permissions';

// the inbox refuses the whole send if any recipient lacks AI
const RECIPIENT_PERMISSION_FLAGS = [
  PermissionFlagType.APPLICATIONS,
  PermissionFlagType.ROLES,
  PermissionFlagType.AI,
];

type NotifyApproversArgs = ApplicationPermissionsPendingEvent & {
  workspaceId: string;
};

@Injectable()
export class ApplicationPendingPermissionsNotificationService {
  private readonly logger = new Logger(
    ApplicationPendingPermissionsNotificationService.name,
  );

  constructor(
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly agentInboxService: AgentInboxService,
    private readonly toolRegistryService: ToolRegistryService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
  ) {}

  async notifyApprovers(args: NotifyApproversArgs): Promise<void> {
    try {
      await this.sendNotification(args);
    } catch (error) {
      this.logger.warn(
        doNotTranslate(
          `Could not notify approvers of application ${args.applicationId} version ${args.version} in workspace ${args.workspaceId}: ${formatErrorWithCause(error)}`,
        ),
      );
    }
  }

  private async sendNotification({
    workspaceId,
    applicationId,
    version,
  }: NotifyApproversArgs): Promise<void> {
    const { featureFlagsMap, flatApplicationMaps, flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'featureFlagsMap',
        'flatApplicationMaps',
        'flatWorkspaceMemberMaps',
      ]);

    if (!featureFlagsMap[FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]) {
      return;
    }

    const application = flatApplicationMaps.byId[applicationId];

    if (!isDefined(application)) {
      return;
    }

    const pendingPermissions =
      await this.applicationGrantRoleService.findPendingPermissions({
        workspaceId,
        applicationId,
      });

    if (!isDefined(pendingPermissions)) {
      return;
    }

    const recipientWorkspaceMemberIds =
      await findWorkspaceMemberIdsWithPermissionFlags({
        workspaceMembers: Object.values(flatWorkspaceMemberMaps.byId).filter(
          isDefined,
        ),
        userWorkspaceIdByUserId:
          flatWorkspaceMemberMaps.userWorkspaceIdByUserId,
        permissionFlags: RECIPIENT_PERMISSION_FLAGS,
        userWorkspaceHasPermissionFlag: ({ userWorkspaceId, permissionFlag }) =>
          this.settingPermissionsService.userWorkspaceHasPermissionFlag({
            workspaceId,
            userWorkspaceId,
            permissionFlag,
          }),
      });

    if (!isNonEmptyArray(recipientWorkspaceMemberIds)) {
      return;
    }

    await this.agentInboxService.sendMessage({
      workspaceId,
      sender: { type: 'application', application },
      input: {
        workspaceMemberIds: recipientWorkspaceMemberIds,
        threadKey: PENDING_PERMISSIONS_THREAD_KEY,
        idempotencyKey: version,
        title: `${application.name} permissions`,
        text: buildPendingPermissionsNoticeText({
          version,
          applicationId: application.id,
          applicationName: application.name,
        }),
        toolCalls: [
          {
            toolName: PROPOSE_TOOL_CALL_TOOL_NAME,
            input: {
              toolName: APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME,
              summary: `Approve the permissions ${application.name} ${version} asks for`,
              arguments: {
                universalIdentifier: application.universalIdentifier,
                version,
              },
            },
          },
        ],
      },
      shouldSupersedeOwnPendingQuestion: true,
      resolveProposal: async (proposeToolCallInput) => {
        const toolContext = await this.buildApproverToolContext({
          workspaceId,
          workspaceMemberId: recipientWorkspaceMemberIds[0],
        });

        return resolveProposedToolCall({
          input: proposeToolCallInput,
          findTool: (toolName) =>
            this.toolRegistryService.findCatalogEntry(toolName, toolContext),
          executeTool: ({ toolName, args }) =>
            this.toolRegistryService.resolveAndExecute(
              toolName,
              args,
              toolContext,
            ),
        });
      },
    });
  }

  // the card is read as an approver reads it, so the recheck on approval compares like with like
  private async buildApproverToolContext({
    workspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<ToolContext> {
    const authContext =
      await this.userWorkspaceAuthContextService.resolveWorkspaceMember({
        workspaceId,
        workspaceMemberId,
        applicationId: null,
      });

    return { workspaceId, authContext };
  }
}
