import { type ApolloClient } from '@apollo/client';
import { getToolName, isToolUIPart } from 'ai';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { invalidateToolIndex } from '@/ai/utils/invalidateToolIndex';
import { isGenericRecordToolName } from '@/ai/utils/tool-display/isGenericRecordToolName';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';
import { GetToolIndexDocument } from '~/generated-metadata/graphql';

const requestedUnknownToolNamesByClient = new WeakMap<
  ApolloClient,
  Set<string>
>();

export const refetchToolIndexOnUnknownTools = ({
  apolloClient,
  messages,
}: {
  apolloClient: ApolloClient;
  messages: ExtendedUIMessage[];
}) => {
  const toolIndex = apolloClient.readQuery({
    query: GetToolIndexDocument,
  })?.getToolIndex;

  if (!isDefined(toolIndex)) {
    return;
  }

  const requestedUnknownToolNames =
    requestedUnknownToolNamesByClient.get(apolloClient) ?? new Set<string>();

  requestedUnknownToolNamesByClient.set(
    apolloClient,
    requestedUnknownToolNames,
  );

  const knownToolNames = new Set(toolIndex.map(({ name }) => name));
  const unknownToolNames = [
    ...new Set(
      messages
        .flatMap(({ parts }) => parts)
        .filter(isToolUIPart)
        // generic record calls display as <operation>_<object>, a name the index never lists
        .filter((part) => !isGenericRecordToolName(getToolName(part)))
        .map(
          (part) =>
            unwrapToolInput({ input: part.input, toolName: getToolName(part) })
              .toolName,
        ),
    ),
  ].filter(
    (toolName) =>
      !knownToolNames.has(toolName) && !requestedUnknownToolNames.has(toolName),
  );

  if (!isNonEmptyArray(unknownToolNames)) {
    return;
  }

  unknownToolNames.forEach((toolName) =>
    requestedUnknownToolNames.add(toolName),
  );

  invalidateToolIndex(apolloClient).catch(() =>
    unknownToolNames.forEach((toolName) =>
      requestedUnknownToolNames.delete(toolName),
    ),
  );
};
