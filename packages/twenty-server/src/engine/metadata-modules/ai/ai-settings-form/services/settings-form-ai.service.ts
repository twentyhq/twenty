import { Injectable } from '@nestjs/common';

import {
  type SettingsFormAiForm,
  settingsFormAiFormSchema,
} from 'twenty-shared/ai';

import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AiGenerateService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/ai-generate.service';
import { parseAgentInputOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/parse-agent-input-or-throw.util';
import { SETTINGS_FORM_AI_CONFIG_BY_FORM_TYPE } from 'src/engine/metadata-modules/ai/ai-settings-form/constants/settings-form-ai-config-by-form-type.constant';
import { type SettingsFormAiResultDTO } from 'src/engine/metadata-modules/ai/ai-settings-form/dtos/settings-form-ai-result.dto';
import { type RunSettingsFormAiInputDTO } from 'src/engine/metadata-modules/ai/ai-settings-form/dtos/run-settings-form-ai.input';
import { UPDATE_FORM_FIELDS_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-settings-form/constants/update-form-fields-tool-name.constant';
import { buildSettingsFormAiSystemPrompt } from 'src/engine/metadata-modules/ai/ai-settings-form/utils/build-settings-form-ai-system-prompt.util';
import { createUpdateFormFieldsTool } from 'src/engine/metadata-modules/ai/ai-settings-form/utils/create-update-form-fields-tool.util';
import { getChatModelId } from 'src/engine/metadata-modules/ai/ai-models/utils/get-chat-model-id.util';

@Injectable()
export class SettingsFormAiService {
  constructor(private readonly aiGenerateService: AiGenerateService) {}

  async run({
    workspace,
    userWorkspaceId,
    workspaceMemberId,
    input: { runId, formType, messages, form: rawForm, modelId },
  }: {
    workspace: FlatWorkspace;
    userWorkspaceId: string;
    workspaceMemberId: string;
    input: RunSettingsFormAiInputDTO;
  }): Promise<SettingsFormAiResultDTO> {
    const {
      editableFields,
      isAutoSaved = false,
      ...formState
    } = parseAgentInputOrThrow({
      schema: settingsFormAiFormSchema,
      input: rawForm,
      label: 'form',
    });
    const { registryToolCategories, registryToolNames, instructions } =
      SETTINGS_FORM_AI_CONFIG_BY_FORM_TYPE[formType];
    const formUpdate: SettingsFormAiForm['values'] = {};

    const result = await this.aiGenerateService.generate({
      workspace,
      requestUserWorkspaceId: userWorkspaceId,
      requestWorkspaceMemberId: workspaceMemberId,
      input: {
        input: messages,
        instructions: [
          buildSettingsFormAiSystemPrompt({ isAutoSaved }),
          instructions,
          `Form state:\n${JSON.stringify(formState, null, 2)}`,
        ].join('\n\n'),
        runId,
        modelId: getChatModelId({ requestedModelId: modelId, workspace }),
      },
      toolsetOverride: {
        authorization: 'caller',
        registryToolCategories,
        registryToolNames,
        extraTools: {
          [UPDATE_FORM_FIELDS_TOOL_NAME]: createUpdateFormFieldsTool({
            editableFields,
            isAutoSaved,
            onUpdate: (update) => Object.assign(formUpdate, update),
          }),
        },
      },
      usageOperationType: UsageOperationType.AI_CHAT_TOKEN,
    });

    return { ...result, formUpdate: result.success ? formUpdate : {} };
  }
}
