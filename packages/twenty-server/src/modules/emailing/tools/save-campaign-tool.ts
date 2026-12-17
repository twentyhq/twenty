import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { EmailingDomainException } from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { MessageCampaignDraftService } from 'src/modules/emailing/services/message-campaign-draft.service';
import {
  type SaveCampaignToolInput,
  SaveCampaignToolInputZodSchema,
} from 'src/modules/emailing/tools/save-campaign-tool.schema';

@Injectable()
export class SaveCampaignTool implements Tool {
  private readonly logger = new Logger(SaveCampaignTool.name);

  description =
    'Create a draft email campaign (messageCampaign record), copy one into a new draft with copyFromId, or edit a draft: name, subject, body, sender, list and unsubscribe topic. ' +
    'The body is a structured email document validated against the campaign email schema before anything is written. ' +
    'Only draft campaigns can be edited, and this tool never sends anything: use send_campaign for that.';
  inputSchema = SaveCampaignToolInputZodSchema;

  constructor(
    private readonly messageCampaignDraftService: MessageCampaignDraftService,
  ) {}

  async execute(
    parameters: SaveCampaignToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    if (!isDefined(context.authContext)) {
      return {
        success: false,
        message: 'Failed to save campaign',
        error: 'This tool needs an authenticated caller',
      };
    }

    try {
      const result = await this.messageCampaignDraftService.saveDraft({
        workspaceId: context.workspaceId,
        authContext: context.authContext,
        campaignId: parameters.id,
        copyFromCampaignId: parameters.copyFromId,
        name: parameters.name,
        subject: parameters.subject,
        body: parameters.body,
        fromAddress: parameters.fromAddress,
        listId: parameters.listId,
        unsubscribeTopicId: parameters.unsubscribeTopicId,
      });

      const createdVerb = isDefined(parameters.copyFromId)
        ? 'copied'
        : 'created';

      return {
        success: true,
        message: result.created
          ? `Draft campaign "${result.campaignName}" ${createdVerb}`
          : `Campaign "${result.campaignName}" updated`,
        result,
      };
    } catch (error) {
      if (error instanceof EmailingDomainException) {
        return {
          success: false,
          message: 'Failed to save campaign',
          error: error.message,
        };
      }

      this.logger.error(`Failed to save campaign: ${error}`);

      return {
        success: false,
        message: 'Failed to save campaign',
        error:
          error instanceof Error ? error.message : 'Failed to save campaign',
      };
    }
  }
}
