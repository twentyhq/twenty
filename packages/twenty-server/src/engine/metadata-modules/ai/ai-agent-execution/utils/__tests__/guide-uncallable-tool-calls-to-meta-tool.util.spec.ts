import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { GENERIC_RECORD_TOOL_NAMES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-names.constant';
import { guideUncallableToolCallsToMetaTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/guide-uncallable-tool-calls-to-meta-tool.util';

const DIRECTLY_CALLABLE = new Set(['execute_tool', 'learn_tools']);

const NO_GENERIC_TOOLS = {
  directlyCallableToolNames: DIRECTLY_CALLABLE,
  replacedRecordToolNames: new Set<string>(),
};

const WITH_GENERIC_TOOLS = {
  directlyCallableToolNames: new Set([
    ...DIRECTLY_CALLABLE,
    ...GENERIC_RECORD_TOOL_NAMES,
  ]),
  replacedRecordToolNames: new Set(['find_many_people']),
};

const buildToolPart = (
  overrides: Record<string, unknown> = {},
): ExtendedUIMessagePart =>
  ({
    type: 'tool-extract_json_paths',
    toolCallId: 'call_1',
    input: { fileId: 'abc' },
    state: 'output-error',
    errorText: "Model tried to call unavailable tool 'extract_json_paths'.",
    ...overrides,
  }) as ExtendedUIMessagePart;

const errorTextOf = (part: ExtendedUIMessagePart): string =>
  (part as { errorText: string }).errorText;

describe('guideUncallableToolCallsToMetaTool', () => {
  it('appends learn_tools -> execute_tool guidance for a direct call to an uncallable tool', () => {
    const [part] = guideUncallableToolCallsToMetaTool({
      parts: [buildToolPart()],
      ...NO_GENERIC_TOOLS,
    });

    expect(errorTextOf(part)).toContain(
      'learn_tools({ toolNames: ["extract_json_paths"] })',
    );
    expect(errorTextOf(part)).toContain(
      'execute_tool({ toolName: "extract_json_paths", arguments: { ... } })',
    );
  });

  it('points per-object record tools to the generic record tools where those are offered', () => {
    const [part] = guideUncallableToolCallsToMetaTool({
      parts: [
        buildToolPart({
          type: 'tool-find_many_people',
          errorText: "Model tried to call unavailable tool 'find_many_people'.",
        }),
      ],
      ...WITH_GENERIC_TOOLS,
    });

    expect(errorTextOf(part)).toContain(
      'Record tools take the object as an argument: call find_records, group_records, create_records, update_record, update_records, upsert_records, delete_records, restore_records, destroy_records, merge_records directly with objectName.',
    );
    expect(errorTextOf(part)).not.toContain('learn_tools');
  });

  it('keeps learn_tools guidance for a metadata tool sharing a record operation prefix', () => {
    const [part] = guideUncallableToolCallsToMetaTool({
      parts: [
        buildToolPart({
          type: 'tool-create_many_object_metadata',
          errorText:
            "Model tried to call unavailable tool 'create_many_object_metadata'.",
        }),
      ],
      ...WITH_GENERIC_TOOLS,
    });

    expect(errorTextOf(part)).toContain(
      'learn_tools({ toolNames: ["create_many_object_metadata"] })',
    );
  });

  it('reads the tool name from a dynamic-tool part', () => {
    const [part] = guideUncallableToolCallsToMetaTool({
      parts: [
        buildToolPart({
          type: 'dynamic-tool',
          toolName: 'search_output',
          errorText: 'Tool execution was interrupted.',
        }),
      ],
      ...NO_GENERIC_TOOLS,
    });

    expect(errorTextOf(part)).toContain(
      'execute_tool({ toolName: "search_output", arguments: { ... } })',
    );
  });

  it('leaves failures of directly callable tools untouched', () => {
    const part = buildToolPart({
      type: 'tool-execute_tool',
      errorText: 'Tool "foo" not found.',
    });

    expect(
      guideUncallableToolCallsToMetaTool({
        parts: [part],
        ...NO_GENERIC_TOOLS,
      }),
    ).toEqual([part]);
  });

  it('leaves successful tool parts untouched', () => {
    const part = buildToolPart({
      state: 'output-available',
      output: { ok: true },
      errorText: undefined,
    });

    expect(
      guideUncallableToolCallsToMetaTool({
        parts: [part],
        ...NO_GENERIC_TOOLS,
      }),
    ).toEqual([part]);
  });

  it('leaves non-tool parts untouched', () => {
    const parts = [{ type: 'text', text: 'hello' }] as ExtendedUIMessagePart[];

    expect(
      guideUncallableToolCallsToMetaTool({ parts, ...NO_GENERIC_TOOLS }),
    ).toEqual(parts);
  });
});
