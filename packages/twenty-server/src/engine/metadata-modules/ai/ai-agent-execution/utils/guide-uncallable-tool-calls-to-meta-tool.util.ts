import {
  getToolName,
  isToolUIPart,
  type UIDataTypes,
  type UIMessagePart,
  type UITools,
} from 'ai';

import { EXECUTE_TOOL_TOOL_NAME } from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';
import { LEARN_TOOLS_TOOL_NAME } from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import { GENERIC_RECORD_TOOL_NAMES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-names.constant';

type ToolCallGuidanceContext = {
  directlyCallableToolNames: ReadonlySet<string>;
  // per-object names are matched exactly: metadata tools share their prefixes (create_many_object_metadata)
  replacedRecordToolNames: ReadonlySet<string>;
};

const buildMetaToolGuidance = ({
  toolName,
  directlyCallableToolNames,
  replacedRecordToolNames,
}: ToolCallGuidanceContext & { toolName: string }): string => {
  if (
    replacedRecordToolNames.has(toolName) &&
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
>({
  parts,
  directlyCallableToolNames,
  replacedRecordToolNames,
}: ToolCallGuidanceContext & { parts: TPart[] }): TPart[] =>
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
      errorText: `${part.errorText ?? ''}${buildMetaToolGuidance({ toolName, directlyCallableToolNames, replacedRecordToolNames })}`,
    };
  });
