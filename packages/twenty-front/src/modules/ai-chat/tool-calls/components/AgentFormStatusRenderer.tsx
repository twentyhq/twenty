import { useLingui } from '@lingui/react/macro';
import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import {
  type RequestFormToolInput,
  type RequestFormToolResult,
} from 'twenty-shared/ai';
import { IconListDetails } from 'twenty-ui/icon';

import { ThinkingStepRowLayout } from '@/ai-chat/thinking-steps/components/ThinkingStepRowLayout';
import { AgentAskStatusRow } from '@/ai-chat/tool-calls/components/AgentAskStatusRow';
import { AgentFormSubmittedDetails } from '@/ai-chat/tool-calls/components/AgentFormSubmittedDetails';

export const AgentFormStatusRenderer = ({
  toolPart,
  isStreaming,
}: {
  toolPart: ToolUIPart | DynamicToolUIPart;
  isStreaming: boolean;
}) => {
  const { t } = useLingui();

  const fields =
    (toolPart.input as Partial<RequestFormToolInput> | undefined)?.fields ?? [];
  const result = (
    toolPart.output as { result?: RequestFormToolResult } | null | undefined
  )?.result;
  const status = result?.status ?? 'pending';
  const values = result?.values ?? {};

  const messageByStatus = {
    pending: t`Waiting for a form to be filled in`,
    skipped: t`Form skipped`,
  };

  if (status === 'answered') {
    return (
      <ThinkingStepRowLayout
        icon={<IconListDetails size={14} />}
        label={t`Request form`}
        isActive={false}
        details={<AgentFormSubmittedDetails fields={fields} values={values} />}
      />
    );
  }

  return (
    <AgentAskStatusRow
      Icon={IconListDetails}
      message={messageByStatus[status]}
      isShimmering={isStreaming && status === 'pending'}
    />
  );
};
