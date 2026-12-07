import {
  type ApplicationConnectionProviderFragmentFragment,
  ConnectionProviderScope,
  type McpServerFragmentFragment,
} from '~/generated-metadata/graphql';

export const mockedMcpServer: McpServerFragmentFragment = {
  __typename: 'McpServer',
  id: '20202020-6d63-4070-8000-000000000001',
  name: 'linear',
  label: 'Linear',
  url: 'https://mcp.linear.app/mcp',
  connectionProviderId: null,
  isActive: true,
  toolsSyncedAt: '2026-11-04T10:00:00.000Z',
  toolsSyncError: null,
  applicationId: '20202020-6d63-4070-8000-000000000002',
  tools: [
    {
      __typename: 'McpServerTool',
      name: 'search_issues',
      description: 'Search issues by text',
      inputSchema: {
        type: 'object',
        properties: { query: { type: 'string' } },
      },
      annotations: { readOnlyHint: true },
    },
    {
      __typename: 'McpServerTool',
      name: 'delete_issue',
      description: 'Delete an issue',
      inputSchema: { type: 'object', properties: { id: { type: 'string' } } },
      annotations: { destructiveHint: true },
    },
  ],
};

export const mockedMcpServerSignInConnectionProvider: ApplicationConnectionProviderFragmentFragment =
  {
    __typename: 'ApplicationConnectionProvider',
    id: '20202020-6d63-4070-8000-000000000003',
    universalIdentifier: '20202020-6d63-4070-8000-000000000099',
    applicationId: mockedMcpServer.applicationId,
    type: 'oauth-discovery',
    name: 'mcp-server-linear-sign-in',
    displayName: 'Linear',
    scope: ConnectionProviderScope.USER,
    logoUrl: null,
    hasConnectionCheck: false,
    oauth: null,
  };

export const mockedMcpServerWithSignIn: McpServerFragmentFragment = {
  ...mockedMcpServer,
  connectionProviderId: mockedMcpServerSignInConnectionProvider.id,
};
