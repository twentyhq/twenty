import { Injectable } from '@nestjs/common';

import { formFlashChatFormSchema } from 'twenty-shared/ai';

import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AiGenerateService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/ai-generate.service';
import { parseAgentInputOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/parse-agent-input-or-throw.util';
import { FORM_FLASH_CHAT_CONFIG_BY_FORM_TYPE } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/constants/form-flash-chat-config-by-form-type.constant';
import { type FormFlashChatResultDTO } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/dtos/form-flash-chat-result.dto';
import { type RunFormFlashChatInputDTO } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/dtos/run-form-flash-chat.input';
import { createUpdateFormFieldsTool } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/utils/create-update-form-fields-tool.util';
import { getChatModelId } from 'src/engine/metadata-modules/ai/ai-models/utils/get-chat-model-id.util';

const UPDATE_FORM_FIELDS_TOOL_NAME = 'update_form_fields';

const FORM_FLASH_CHAT_SYSTEM_PROMPT = `You are Twenty's assistant, in a small chat attached to a settings form the person has open. Help them fill in that form.

- The form state below is their current draft. It is unsaved and may be incomplete or invalid.
- Change the form only with ${UPDATE_FORM_FIELDS_TOOL_NAME}, and only its editable fields. Each value replaces the whole field.
- Your changes stay in the form until the person saves it with the form's own Save button. You cannot save, submit or leave the page, so never say you did.
- The form applies your updates when you finish, only to fields the person has not edited meanwhile. What was applied shows in the conversation and in the next form state.
- Ask one short question when the request is ambiguous. Otherwise make the change and say in one or two sentences what you changed.
- Read metadata only through your tools. You cannot read or change records.`;

@Injectable()
export class FormFlashChatService {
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
    input: RunFormFlashChatInputDTO;
  }): Promise<FormFlashChatResultDTO> {
    const { editableFields, ...formState } = parseAgentInputOrThrow({
      schema: formFlashChatFormSchema,
      input: rawForm,
      label: 'form',
    });
    const { registryToolNames, instructions } =
      FORM_FLASH_CHAT_CONFIG_BY_FORM_TYPE[formType];
    const formUpdate: Record<string, string | null> = {};

    const result = await this.aiGenerateService.generate({
      workspace,
      requestUserWorkspaceId: userWorkspaceId,
      requestWorkspaceMemberId: workspaceMemberId,
      input: {
        input: messages,
        instructions: [
          FORM_FLASH_CHAT_SYSTEM_PROMPT,
          instructions,
          `Form state:\n${JSON.stringify(formState, null, 2)}`,
        ].join('\n\n'),
        runId,
        modelId: getChatModelId({ requestedModelId: modelId, workspace }),
      },
      toolsetOverride: {
        authorization: 'caller',
        registryToolNames,
        extraTools: {
          [UPDATE_FORM_FIELDS_TOOL_NAME]: createUpdateFormFieldsTool({
            editableFields,
            onUpdate: (update) => Object.assign(formUpdate, update),
          }),
        },
      },
    });

    return { ...result, formUpdate };
  }
}
