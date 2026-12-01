import { isNonEmptyString } from '@sniptt/guards';
import { getToolName, isToolUIPart } from 'ai';
import {
  ASK_QUESTION_TOOL_NAME,
  type ExtendedUIMessagePart,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  REQUEST_FORM_TOOL_NAME,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type ChatPartBlock } from '../../types/ChatPartBlock';
import { getProposalResult } from './getProposalResult';
import { getQuestionBlockData } from './getQuestionBlockData';

export const groupMessageParts = (
  parts: ExtendedUIMessagePart[],
): ChatPartBlock[] =>
  parts.reduce<ChatPartBlock[]>((blocks, part, index) => {
    if (part.type === 'text') {
      return !isNonEmptyString(part.text.trim())
        ? blocks
        : [...blocks, { type: 'text', key: `text-${index}`, text: part.text }];
    }

    if (!isToolUIPart(part)) {
      return blocks;
    }

    const toolName = getToolName(part);
    const proposalResult =
      toolName === PROPOSE_TOOL_CALL_TOOL_NAME && 'output' in part
        ? getProposalResult(part.output)
        : null;

    if (isDefined(proposalResult)) {
      return [
        ...blocks,
        {
          type: 'approval',
          key: part.toolCallId,
          toolCallId: part.toolCallId,
          result: proposalResult,
        },
      ];
    }

    const questionData =
      toolName === ASK_QUESTION_TOOL_NAME
        ? getQuestionBlockData({
            input: part.input,
            output: 'output' in part ? part.output : undefined,
          })
        : null;

    if (isDefined(questionData)) {
      return [
        ...blocks,
        {
          type: 'question',
          key: part.toolCallId,
          toolCallId: part.toolCallId,
          ...questionData,
        },
      ];
    }

    // The pane has no form UI, so an unanswered form is pointed out instead of left as a silent step
    if (
      toolName === REQUEST_FORM_TOOL_NAME &&
      !part.state.startsWith('output-')
    ) {
      return [...blocks, { type: 'form', key: part.toolCallId }];
    }

    const step = {
      toolCallId: part.toolCallId,
      toolName,
      input: part.input,
      state: part.state,
    };
    const lastBlock = blocks.at(-1);

    if (lastBlock?.type === 'steps') {
      return [
        ...blocks.slice(0, -1),
        { ...lastBlock, steps: [...lastBlock.steps, step] },
      ];
    }

    return [
      ...blocks,
      { type: 'steps', key: `steps-${part.toolCallId}`, steps: [step] },
    ];
  }, []);
