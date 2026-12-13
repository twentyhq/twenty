import { ToolCategory } from 'twenty-shared/ai';
import { MessageCampaignStatus } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { EmailGroupAccessService } from 'src/engine/core-modules/emailing-domain/services/email-group-access.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildUsageSpendersFromAuthContext } from 'src/engine/core-modules/usage/utils/build-usage-spenders-from-auth-context.util';
import { MESSAGE_CAMPAIGN_WRITE_ACCESS_POLICY } from 'src/modules/emailing/constants/message-campaign-write-access-policy.constant';
import { SEND_CAMPAIGN_TOOL_NAME } from 'src/modules/emailing/constants/send-campaign-tool-name.constant';
import { MessageCampaignScheduleService } from 'src/modules/emailing/services/message-campaign-schedule.service';
import { MessageCampaignService } from 'src/modules/emailing/services/message-campaign.service';

const sendCampaignInputSchema = z.strictObject({
  id: z.uuid().describe('The UUID of the messageCampaign record.'),
  dryRun: z
    .boolean()
    .default(true)
    .describe(
      'Defaults to true: nothing is sent, and the result is the audience (sendable count, skipped recipients and why) and any blockers. Pass false to send.',
    ),
  toAddress: z
    .email()
    .optional()
    .describe(
      'With dryRun: false, sends one test email to this address only. Variables render with empty values or their fallbacks; status and statistics are unchanged.',
    ),
  scheduledAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .describe(
      'ISO 8601 date-time in the future to schedule the send for. Omit to send now.',
    ),
  expectedRecipientCount: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe(
      'Required to send to the list: the sendable count from a dry run that the person approved. The send is refused if the audience no longer matches it.',
    ),
});

@DefineTool({
  name: SEND_CAMPAIGN_TOOL_NAME,
  category: ToolCategory.ACTION,
  accessPolicy: MESSAGE_CAMPAIGN_WRITE_ACCESS_POLICY,
  isDestructive: true,
  isOpenWorld: true,
  description:
    'Check, test or send an email campaign. By default this is a dry run that sends nothing: show the person the sendable count and blockers. ' +
    'With dryRun: false and toAddress, sends one test email to that address. ' +
    'With dryRun: false and expectedRecipientCount, emails the whole list now or at scheduledAt; this reaches real people and cannot be undone once sending starts, so only do it after the person explicitly asked to send and approved the count. ' +
    'Unsubscribed and suppressed recipients are always skipped. A scheduled send goes to the list as it is at send time. Read the messageCampaign record to follow progress and statistics.',
})
export class SendCampaignTool extends BaseTool<typeof sendCampaignInputSchema> {
  readonly inputSchema = sendCampaignInputSchema;

  constructor(
    private readonly messageCampaignService: MessageCampaignService,
    private readonly messageCampaignScheduleService: MessageCampaignScheduleService,
    private readonly emailGroupAccessService: EmailGroupAccessService,
  ) {
    super();
  }

  async execute({
    input: { id, dryRun, toAddress, scheduledAt, expectedRecipientCount },
    context: { workspaceId, userWorkspaceId, application, authContext, locale },
  }: ToolExecuteArgs<typeof sendCampaignInputSchema>): Promise<ToolOutput> {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Failed to send campaign',
        error: 'This tool needs an authenticated caller',
      };
    }

    if (
      isDefined(toAddress) &&
      (dryRun || isDefined(scheduledAt) || isDefined(expectedRecipientCount))
    ) {
      return {
        success: false,
        message: 'Failed to send campaign',
        error:
          'A test send takes only id, toAddress and dryRun: false; scheduledAt and expectedRecipientCount apply to sending to the list',
      };
    }

    this.emailGroupAccessService.validateEmailGroupAccessOrThrow();

    const spenders = buildUsageSpendersFromAuthContext(authContext);
    const scheduledAtDate = isDefined(scheduledAt)
      ? new Date(scheduledAt)
      : undefined;

    if (dryRun) {
      const preview = await this.messageCampaignService.previewSend({
        workspaceId,
        spenders,
        campaignId: id,
        scheduledAt: scheduledAtDate,
        locale,
      });

      return {
        success: true,
        message:
          preview.blockers.length > 0
            ? `Dry run: campaign cannot be sent: ${preview.blockers.map(({ message }) => message).join(' ')}`
            : `Dry run: campaign can be sent to ${preview.audience?.sendable ?? 0} recipient(s); nothing was sent`,
        result: preview,
      };
    }

    if (isDefined(toAddress)) {
      const { messageId } = await this.messageCampaignService.sendCampaignTest({
        workspaceId,
        spenders,
        campaignId: id,
        toAddress,
      });

      return {
        success: true,
        message: `Test email sent to ${toAddress}`,
        result: { messageId },
      };
    }

    if (!isDefined(expectedRecipientCount)) {
      return {
        success: false,
        message: 'Failed to send campaign',
        error:
          'Pass expectedRecipientCount, the sendable count of a dry run that the person approved',
      };
    }

    // The list send runs as a member: their roles, their email channel and, when scheduled, their identity at send time
    if (!isDefined(userWorkspaceId)) {
      return {
        success: false,
        message: 'Failed to send campaign',
        error:
          'Sending to the list needs a workspace member; API keys can run a dry run or a test send',
      };
    }

    const { queuedCount } =
      await this.messageCampaignScheduleService.sendNowOrScheduleOrThrow({
        workspaceId,
        userWorkspaceId,
        applicationId: application?.id,
        campaignId: id,
        scheduledAt: scheduledAtDate,
        expectedRecipientCount,
      });

    return {
      success: true,
      message: isDefined(scheduledAtDate)
        ? `Campaign scheduled for ${scheduledAtDate.toISOString()} to ${queuedCount} recipient(s)`
        : `Campaign is sending to ${queuedCount} recipient(s)`,
      result: {
        id,
        status: isDefined(scheduledAtDate)
          ? MessageCampaignStatus.SCHEDULED
          : MessageCampaignStatus.SENDING,
        queuedCount,
      },
    };
  }
}
