import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
  REACT_TO_MESSAGE_TOOL_NAME,
  SEARCH_RECORDS_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { ACTION_TOOL_STATUS_LABELS } from '@/ai/constants/ActionToolStatusLabels';
import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { type ToolInput } from '@/ai/types/ToolInput';
import { buildAttachConversationToRecordsStatusMessage } from '@/ai/utils/tool-display/buildAttachConversationToRecordsStatusMessage';
import { buildCrudToolStatusMessage } from '@/ai/utils/tool-display/buildCrudToolStatusMessage';
import { buildNamedItemsStatusMessage } from '@/ai/utils/tool-display/buildNamedItemsStatusMessage';
import { extractSearchQuery } from '@/ai/utils/tool-display/extractSearchQuery';
import { hasToolOutputFailed } from '@/ai/utils/tool-display/hasToolOutputFailed';
import { humanizeToolName } from '@/ai/utils/tool-display/humanizeToolName';
import { pickStatusLabel } from '@/ai/utils/tool-display/pickStatusLabel';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

const ModelGeneratedLabelSchema = z.object({
  loadingMessage: z.string(),
  completedMessage: z.string().optional(),
});
const LearnToolsSchema = z.object({ toolNames: z.array(z.string()) });
const LoadSkillsSchema = z.object({ skillNames: z.array(z.string()) });
const ReactToMessageSchema = z.object({ emoji: z.string() });

export const getToolDisplayMessage = ({
  input: rawInput,
  toolName: rawToolName,
  isFinished,
  displayContext,
  output,
}: {
  input: ToolInput;
  toolName: string;
  isFinished: boolean;
  displayContext: ToolDisplayContext;
  output?: unknown;
}): string => {
  const { toolInput: input, toolName } = unwrapToolInput({
    input: rawInput,
    toolName: rawToolName,
  });

  switch (toolName) {
    case 'web_search':
    case 'app_exa_web_search': {
      const query = extractSearchQuery(input);

      if (isNonEmptyString(query)) {
        return pickStatusLabel({
          isFinished,
          completedLabel: t`Searched the web for ${query}`,
          loadingLabel: t`Searching the web for ${query}`,
        });
      }

      return pickStatusLabel({
        isFinished,
        completedLabel: t`Searched the web`,
        loadingLabel: t`Searching the web`,
      });
    }
    case SEARCH_RECORDS_TOOL_NAME: {
      const query = extractSearchQuery(input);

      if (isNonEmptyString(query)) {
        return pickStatusLabel({
          isFinished,
          completedLabel: t`Searched records for ${query}`,
          loadingLabel: t`Searching records for ${query}`,
        });
      }

      return pickStatusLabel({
        isFinished,
        completedLabel: t`Searched records`,
        loadingLabel: t`Searching records`,
      });
    }
    case 'learn_tools': {
      const parsed = LearnToolsSchema.safeParse(input);

      return buildNamedItemsStatusMessage({
        names: parsed.success ? parsed.data.toolNames : [],
        isFinished,
        displayContext,
        output,
        loadingLabel: (formattedNames) => t`Learning ${formattedNames}`,
        completedLabel: (formattedNames) => t`Learned ${formattedNames}`,
        loadingFallback: t`Learning tools...`,
        completedFallback: t`Learned tools`,
      });
    }
    case 'load_skills': {
      const parsed = LoadSkillsSchema.safeParse(input);

      return buildNamedItemsStatusMessage({
        names: parsed.success ? parsed.data.skillNames : [],
        isFinished,
        displayContext,
        output,
        loadingLabel: (formattedNames) => t`Loading ${formattedNames}`,
        completedLabel: (formattedNames) => t`Loaded ${formattedNames}`,
        loadingFallback: t`Loading skills...`,
        completedFallback: t`Loaded skills`,
      });
    }
    case 'code_interpreter': {
      const parsed = ModelGeneratedLabelSchema.safeParse(input);

      if (parsed.success && isNonEmptyString(parsed.data.loadingMessage)) {
        const completedMessage = isNonEmptyString(parsed.data.completedMessage)
          ? parsed.data.completedMessage
          : parsed.data.loadingMessage;

        return pickStatusLabel({
          isFinished,
          completedLabel: completedMessage,
          loadingLabel: parsed.data.loadingMessage,
        });
      }

      return pickStatusLabel({
        isFinished,
        completedLabel: t`Ran code`,
        loadingLabel: t`Running code`,
      });
    }
    case ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME:
      return buildAttachConversationToRecordsStatusMessage({
        input,
        isFinished,
        displayContext,
        output,
      });
    case REACT_TO_MESSAGE_TOOL_NAME: {
      const parsed = ReactToMessageSchema.safeParse(input);
      const emoji = parsed.success ? parsed.data.emoji : '';
      const hasFailed = hasToolOutputFailed(output);

      return pickStatusLabel({
        isFinished,
        completedLabel: hasFailed
          ? t`Could not react with ${emoji}`
          : t`Reacted with ${emoji}`,
        loadingLabel: t`Reacting with ${emoji}`,
      });
    }
    default: {
      const crudMessage = buildCrudToolStatusMessage({
        toolName,
        toolInput: input,
        isFinished,
        displayContext,
      });

      if (isDefined(crudMessage)) {
        return crudMessage;
      }

      const actionStatusLabels =
        displayContext.indexByName.get(toolName)?.category ===
        ToolCategory.ACTION
          ? ACTION_TOOL_STATUS_LABELS[toolName]
          : undefined;

      if (isDefined(actionStatusLabels)) {
        return pickStatusLabel({
          isFinished,
          loadingLabel: i18n._(actionStatusLabels.loading),
          completedLabel: i18n._(actionStatusLabels.completed),
        });
      }

      const indexLabel = displayContext.labelByName.get(toolName);

      if (!isDefined(indexLabel) && toolName === EXECUTE_TOOL_NAME) {
        return pickStatusLabel({
          isFinished,
          loadingLabel: t`Using a tool`,
          completedLabel: t`Used a tool`,
        });
      }

      const label = indexLabel ?? humanizeToolName(toolName);

      return pickStatusLabel({
        isFinished,
        loadingLabel: t`Running ${label}`,
        completedLabel: t`Ran ${label}`,
      });
    }
  }
};
