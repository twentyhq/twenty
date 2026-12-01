import {
  getToolName,
  isToolUIPart,
  type UIDataTypes,
  type UIMessagePart,
  type UITools,
} from 'ai';

import {
  DATABASE_CRUD_OPERATIONS,
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
} from 'twenty-shared/ai';

import {
  EXECUTE_TOOL_TOOL_NAME,
  LEARN_TOOLS_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools';

const GENERIC_RECORD_TOOL_NAMES = Object.keys(
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
);

const isPerObjectRecordToolName = (toolName: string): boolean =>
  DATABASE_CRUD_OPERATIONS.some((operation) =>
    toolName.startsWith(`${operation}_`),
  );

const buildMetaToolGuidance = (
  toolName: string,
  directlyCallableToolNames: Set<string>,
): string => {
  // where the generic record tools are offered, per-object record tools are not reachable
  if (
    isPerObjectRecordToolName(toolName) &&
    GENERIC_RECORD_TOOL_NAMES.every((name) =>
      directlyCallableToolNames.has(name),
    )
  ) {
    return (
      ` "${toolName}" is not a tool here. Record tools take the object as an argument: ` +
      `call ${GENERIC_RECORD_TOOL_NAMES.join(', ')} directly with objectName.`
    );
  }

  return (
    ` "${toolName}" is not directly callable. Discover its input schema with ` +
    `${LEARN_TOOLS_TOOL_NAME}({ toolNames: ["${toolName}"] }), then run it through ` +
    `${EXECUTE_TOOL_TOOL_NAME}({ toolName: "${toolName}", arguments: { ... } }).`
  );
};

export const guideUncallableToolCallsToMetaTool = <
  TPart extends UIMessagePart<UIDataTypes, UITools>,
>(
  parts: TPart[],
  directlyCallableToolNames: Set<string>,
): TPart[] =>
  parts.map((part) => {
    if (!isToolUIPart(part) || part.state !== 'output-error') {
      return part;
    }

    const toolName = getToolName(part);

    if (directlyCallableToolNames.has(toolName)) {
      return part;
    }

    return {
      ...part,
      errorText: `${part.errorText ?? ''}${buildMetaToolGuidance(toolName, directlyCallableToolNames)}`,
    };
  });
