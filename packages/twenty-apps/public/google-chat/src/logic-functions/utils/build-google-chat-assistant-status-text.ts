import { isNonEmptyString, isObject, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

const EXECUTE_TOOL_NAME = 'execute_tool';
const TOOL_CALL_CHUNK_TYPE = 'tool-input-available';

const RECORD_VERBS: Record<string, string> = {
  find: 'Looking up',
  group: 'Summarizing',
  create: 'Creating',
  update: 'Updating',
  upsert: 'Saving',
  delete: 'Deleting',
  restore: 'Restoring',
  destroy: 'Deleting',
  merge: 'Merging',
};

const FIXED_LABELS: Record<string, string> = {
  search_records: 'Searching records',
  web_search: 'Searching the web',
  code_interpreter: 'Running code',
};

// The agent calls these to prepare, which says nothing a reader can use
const SILENT_TOOL_NAMES = new Set([
  'learn_tools',
  'load_skills',
  'list_skills',
  'get_workspace_schema',
  'get_tool_catalog',
]);

const OBJECT_TOOL_PATTERN = /^([a-z]+)_(one|many|by)_([a-z0-9_]+)$/;
const GENERIC_RECORD_TOOL_PATTERN = /^([a-z]+)_records?$/;

const toWords = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_.-]+/g, ' ')
    .trim()
    .toLowerCase();

const readToolCall = (
  chunk: Record<string, unknown>,
): { toolName: string; input: unknown } | undefined => {
  if (chunk.type !== TOOL_CALL_CHUNK_TYPE || !isString(chunk.toolName)) {
    return undefined;
  }

  const { toolName, input } = chunk;

  if (
    toolName === EXECUTE_TOOL_NAME &&
    isObject(input) &&
    'toolName' in input &&
    isString(input.toolName)
  ) {
    return {
      toolName: input.toolName,
      input: 'arguments' in input ? input.arguments : undefined,
    };
  }

  return { toolName, input };
};

const buildLabel = ({
  toolName,
  input,
}: {
  toolName: string;
  input: unknown;
}): string | undefined => {
  if (SILENT_TOOL_NAMES.has(toolName) || toolName === EXECUTE_TOOL_NAME) {
    return undefined;
  }

  if (isDefined(FIXED_LABELS[toolName])) {
    return FIXED_LABELS[toolName];
  }

  const [, genericVerb] = GENERIC_RECORD_TOOL_PATTERN.exec(toolName) ?? [];

  if (isDefined(genericVerb) && isDefined(RECORD_VERBS[genericVerb])) {
    const objectName =
      isObject(input) && 'objectName' in input ? input.objectName : undefined;

    return isNonEmptyString(objectName)
      ? `${RECORD_VERBS[genericVerb]} ${toWords(objectName)} records`
      : `${RECORD_VERBS[genericVerb]} records`;
  }

  const [, verb, count, objectName] = OBJECT_TOOL_PATTERN.exec(toolName) ?? [];

  if (isDefined(verb) && isDefined(RECORD_VERBS[verb])) {
    return `${RECORD_VERBS[verb]} ${count === 'one' ? 'one ' : ''}${toWords(objectName)}`;
  }

  return `Running ${toWords(toolName)}`;
};

export const buildGoogleChatAssistantStatusText = (
  chunks: Record<string, unknown>[],
): string | undefined => {
  const label = chunks
    .map(readToolCall)
    .filter(isDefined)
    .map(buildLabel)
    .filter(isDefined)
    .pop();

  return isDefined(label) ? `_${label}…_` : undefined;
};
