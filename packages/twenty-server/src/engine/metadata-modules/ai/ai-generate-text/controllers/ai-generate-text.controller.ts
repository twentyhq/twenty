import {
  Body,
  Controller,
  Header,
  Post,
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { generateText } from 'ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { ApiPath } from 'twenty-shared/types';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AI_GENERATE_TEXT_DEPRECATION_HEADER_VALUE } from 'src/engine/metadata-modules/ai/ai-generate-text/constants/ai-generate-text-deprecation-header-value.constant';
import { UsageLimitRestApiExceptionFilter } from 'src/engine/core-modules/usage-limit/filters/usage-limit-rest-api-exception.filter';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { buildUsageSpendersFromAuthContext } from 'src/engine/core-modules/usage/utils/build-usage-spenders-from-auth-context.util';
import type { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { AiRestApiExceptionFilter } from 'src/engine/metadata-modules/ai/filters/ai-api-exception.filter';
import { BillingRestApiExceptionFilter } from 'src/engine/core-modules/billing/filters/billing-api-exception.filter';
import { GenerateTextInput } from 'src/engine/metadata-modules/ai/ai-generate-text/dtos/generate-text.input';
import { AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';
import { buildReasoningProviderOptions } from 'src/engine/metadata-modules/ai/ai-models/utils/build-reasoning-provider-options.util';
import { buildAiTelemetry } from 'src/engine/metadata-modules/ai/ai-models/utils/build-ai-telemetry.util';
import { withDedicatedAiTrace } from 'src/engine/metadata-modules/ai/ai-models/utils/with-dedicated-ai-trace.util';
import { PermissionsRestApiExceptionFilter } from 'src/engine/permissions/utils/permissions-rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { AUTO_SELECT_MODEL_ID_BY_TIER } from 'twenty-shared/ai';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@Controller(`${ApiPath.Rest}/ai`)
@UseGuards(
  JwtAuthGuard,
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: true,
      oauthClient: true,
      application: true,
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseFilters(
  RestApiExceptionFilter,
  PermissionsRestApiExceptionFilter,
  AiRestApiExceptionFilter,
  UsageLimitRestApiExceptionFilter,
  BillingRestApiExceptionFilter,
  AuthRestApiExceptionFilter,
)
export class AiGenerateTextController {
  constructor(
    private readonly aiModelRegistryService: AiModelRegistryService,
    private readonly aiBillingService: AiBillingService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
  ) {}

  // deprecated: use the `generate` GraphQL mutation, or ai.generate in a logic function
  @Post('generate-text')
  @Header('Deprecation', AI_GENERATE_TEXT_DEPRECATION_HEADER_VALUE)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async handleGenerateText(
    @Body() body: GenerateTextInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ) {
    const usageSpenders = buildUsageSpendersFromAuthContext(
      getWorkspaceAuthContext(),
    );

    if (this.aiModelRegistryService.getAvailableModels().length === 0) {
      throw new AiException(
        'No AI models are available. Please configure at least one AI provider API key.',
        AiExceptionCode.API_KEY_NOT_CONFIGURED,
      );
    }

    await this.aiBillingService.assertAiExecutionAllowed({
      workspaceId: workspace.id,
      operationType: UsageOperationType.AI_WORKFLOW_TOKEN,
      spenders: usageSpenders,
    });

    const resolvedModelId = body.modelId ?? AUTO_SELECT_MODEL_ID_BY_TIER.fast;
    const aiDataPolicy =
      await this.workspaceAiDataPolicyService.getEffectiveAiDataPolicy(
        workspace,
      );

    const isContentRecordingAllowed =
      await this.workspaceAiDataPolicyService.isContentRecordingAllowed(
        workspace,
      );

    this.aiModelRegistryService.validateModelAvailabilityOrThrow({
      modelId: resolvedModelId,
      aiDataPolicy,
    });

    const registeredModel =
      await this.aiModelRegistryService.resolveModelForAgent(
        { modelId: resolvedModelId },
        { ...workspace, effectiveAiDataPolicy: aiDataPolicy },
      );

    let result: Awaited<ReturnType<typeof generateText>> | undefined;

    try {
      result = await withDedicatedAiTrace(() =>
        generateText({
          model: registeredModel.model,
          providerOptions: buildReasoningProviderOptions(registeredModel),
          instructions: body.systemPrompt,
          prompt: body.userPrompt,
          experimental_download: async () => {
            throw new AiException(
              'File URLs are not supported in generate-text prompts.',
              AiExceptionCode.INVALID_AGENT_INPUT,
            );
          },
          ...buildAiTelemetry({
            functionId: 'ai-generate-text',
            isContentRecordingAllowed,
            workspaceId: workspace.id,
            userWorkspaceId,
          }),
        }),
      );

      return {
        text: result.text,
        usage: {
          inputTokens: result.usage?.inputTokens ?? 0,
          outputTokens: result.usage?.outputTokens ?? 0,
        },
      };
    } finally {
      if (result) {
        void this.aiBillingService.calculateAndBillUsage({
          modelId: registeredModel.modelId,
          billingInput: { usage: result.usage },
          workspaceId: workspace.id,
          operationType: UsageOperationType.AI_WORKFLOW_TOKEN,
          spenders: usageSpenders,
        });
      }
    }
  }
}
