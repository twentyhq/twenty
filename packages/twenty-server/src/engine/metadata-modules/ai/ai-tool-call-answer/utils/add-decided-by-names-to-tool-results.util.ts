import { isNonEmptyString } from '@sniptt/guards';
import { isToolUIPart } from 'ai';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { DECIDED_BY_WORKSPACE_MEMBER_NAME_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/constants/decided-by-workspace-member-name-max-length.constant';
import { sanitizePromptContextLine } from 'src/utils/sanitize-prompt-context-line.util';

const addDecidedByNameToToolOutput = ({
  toolOutput,
  workspaceMemberById,
}: {
  toolOutput: unknown;
  workspaceMemberById: FlatWorkspaceMemberMaps['byId'];
}): unknown => {
  if (
    !isPlainObject(toolOutput) ||
    !isPlainObject(toolOutput.result) ||
    !isNonEmptyString(toolOutput.result.decidedByWorkspaceMemberId)
  ) {
    return toolOutput;
  }

  const workspaceMember =
    workspaceMemberById[toolOutput.result.decidedByWorkspaceMemberId];
  const name = isDefined(workspaceMember)
    ? sanitizePromptContextLine({
        value: getWorkspaceMemberNameOrEmail(workspaceMember),
        maxLength: DECIDED_BY_WORKSPACE_MEMBER_NAME_MAX_LENGTH,
      })
    : null;

  return isDefined(name)
    ? {
        ...toolOutput,
        result: { ...toolOutput.result, decidedByWorkspaceMemberName: name },
      }
    : toolOutput;
};

export const addDecidedByNamesToToolResults = ({
  messages,
  workspaceMemberById,
}: {
  messages: ExtendedUIMessage[];
  workspaceMemberById: FlatWorkspaceMemberMaps['byId'];
}): ExtendedUIMessage[] =>
  messages.map((message) => ({
    ...message,
    parts: message.parts.map((part) =>
      isToolUIPart(part) && part.state === 'output-available'
        ? {
            ...part,
            output: addDecidedByNameToToolOutput({
              toolOutput: part.output,
              workspaceMemberById,
            }),
          }
        : part,
    ),
  }));
