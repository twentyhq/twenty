import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { refetchToolIndexOnUnknownTools } from '@/ai-chat/instance/utils/refetchToolIndexOnUnknownTools';
import { GetToolIndexDocument } from '~/generated-metadata/graphql';

const buildApolloClient = () => {
  const apolloClient = new ApolloClient({
    cache: new InMemoryCache(),
    link: ApolloLink.empty(),
  });

  apolloClient.writeQuery({
    query: GetToolIndexDocument,
    data: { getToolIndex: [] },
  });

  const refetchQueries = jest
    .spyOn(apolloClient, 'refetchQueries')
    .mockResolvedValue([]);

  return { apolloClient, refetchQueries };
};

const buildMessage = (
  parts: ExtendedUIMessage['parts'],
): ExtendedUIMessage => ({ id: 'message-id', role: 'assistant', parts });

describe('refetchToolIndexOnUnknownTools', () => {
  it('should not refetch the tool index for generic record tool calls', () => {
    const { apolloClient, refetchQueries } = buildApolloClient();

    refetchToolIndexOnUnknownTools({
      apolloClient,
      messages: [
        buildMessage([
          {
            type: 'tool-find_records',
            toolCallId: 'call-1',
            state: 'output-available',
            input: { objectName: 'person' },
            output: {},
          },
        ]),
      ],
    });

    expect(refetchQueries).not.toHaveBeenCalled();
  });

  it('should refetch the tool index for a tool it does not list', () => {
    const { apolloClient, refetchQueries } = buildApolloClient();

    refetchToolIndexOnUnknownTools({
      apolloClient,
      messages: [
        buildMessage([
          {
            type: 'tool-execute_tool',
            toolCallId: 'call-1',
            state: 'output-available',
            input: { toolName: 'new_tool', arguments: {} },
            output: {},
          },
        ]),
      ],
    });

    expect(refetchQueries).toHaveBeenCalledTimes(1);
  });
});
