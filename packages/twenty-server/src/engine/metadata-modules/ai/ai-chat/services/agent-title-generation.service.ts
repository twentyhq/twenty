import { Injectable, Logger } from '@nestjs/common';

import { type LanguageModelUsage, Output, generateText } from 'ai';
import { TAG_COLORS } from 'twenty-shared/constants';
import { z } from 'zod';

import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type GeneratedInboxThreadTitleAndAvatar } from 'src/engine/metadata-modules/ai/ai-chat/types/generated-inbox-thread-title-and-avatar.type';
import { buildGeneratedInboxThreadAvatar } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-generated-inbox-thread-avatar.util';
import { AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { buildAiTelemetry } from 'src/engine/metadata-modules/ai/ai-models/utils/build-ai-telemetry.util';
import { AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';
import { buildReasoningProviderOptions } from 'src/engine/metadata-modules/ai/ai-models/utils/build-reasoning-provider-options.util';

// Plain strings: a value outside a schema enum would fail the whole generation, title included
const GENERATED_INBOX_THREAD_TITLE_AND_AVATAR_SCHEMA = z.object({
  title: z.string(),
  avatarGlyph: z
    .string()
    .describe(
      'One emoji, or one Tabler icon name written in PascalCase with the Icon prefix, such as IconRocket',
    ),
  avatarColor: z.string().describe(`One of: ${TAG_COLORS.join(', ')}`),
});

@Injectable()
export class AgentTitleGenerationService {
  private readonly logger = new Logger(AgentTitleGenerationService.name);

  constructor(
    private readonly aiModelRegistryService: AiModelRegistryService,
    private readonly aiBillingService: AiBillingService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
  ) {}

  async generateThreadTitleAndAvatar(
    messageContent: string,
    workspaceId: string,
    userWorkspaceId: string | null,
  ): Promise<GeneratedInboxThreadTitleAndAvatar> {
    await this.aiBillingService.assertAiExecutionAllowed({
      workspaceId,
      operationType: UsageOperationType.AI_CHAT_TOKEN,
      spenders: { userWorkspaceId },
    });

    const aiDataPolicy =
      await this.workspaceAiDataPolicyService.getAiDataPolicyOrThrow(
        workspaceId,
      );

    const isContentRecordingAllowed =
      await this.workspaceAiDataPolicyService.isContentRecordingAllowedOrThrow(
        workspaceId,
      );

    const defaultModel = this.aiModelRegistryService.findDefaultModelForTier({
      tier: 'fast',
      aiDataPolicy,
      arePremiumModelsAllowed:
        await this.aiBillingService.arePremiumModelsAllowed(workspaceId),
    });

    if (!defaultModel) {
      this.logger.warn('No default AI model available for title generation');

      return {
        title: this.generateFallbackTitle(messageContent),
        avatar: null,
      };
    }

    let usage: LanguageModelUsage | undefined;

    try {
      const result = await generateText({
        model: defaultModel.model,
        providerOptions: buildReasoningProviderOptions(defaultModel),
        output: Output.object({
          schema: GENERATED_INBOX_THREAD_TITLE_AND_AVATAR_SCHEMA,
        }),
        prompt: `Generate a concise, descriptive title (maximum 60 characters) for a chat thread based on the following message. The title should capture the main topic or purpose of the conversation. Also pick an avatar for the thread: the emoji or the icon that best represents its topic, and the colour that best fits it. Message: "${messageContent}"`,
        ...buildAiTelemetry({
          functionId: 'agent-title-generation',
          isContentRecordingAllowed,
          workspaceId,
          userWorkspaceId,
        }),
      });

      usage = result.usage;

      return {
        title: this.cleanTitle(result.output.title),
        avatar: buildGeneratedInboxThreadAvatar({
          glyph: result.output.avatarGlyph,
          color: result.output.avatarColor,
        }),
      };
    } catch (error) {
      this.logger.error('Failed to generate title with AI:', error);

      return {
        title: this.generateFallbackTitle(messageContent),
        avatar: null,
      };
    } finally {
      if (usage) {
        void this.aiBillingService.calculateAndBillUsage({
          modelId: defaultModel.modelId,
          billingInput: { usage },
          workspaceId,
          operationType: UsageOperationType.AI_CHAT_TOKEN,
          spenders: { userWorkspaceId },
        });
      }
    }
  }

  private generateFallbackTitle(messageContent: string): string {
    const cleanContent = messageContent.trim().replace(/\s+/g, ' ');
    const title = cleanContent.substring(0, 50);

    return cleanContent.length > 50 ? `${title}...` : title;
  }

  private cleanTitle(title: string): string {
    return title
      .replace(/^["']|["']$/g, '')
      .trim()
      .replace(/\s+/g, ' ');
  }
}
