import { gql } from 'graphql-tag';

import { makeMetadataApiRequest } from './make-metadata-api-request.util';

const MCP_SERVER_FIELDS = `
  id
  name
  label
  url
  connectionProviderId
  signInScope
  isActive
  tools {
    name
    description
    inputSchema
    annotations
  }
  toolsSyncedAt
  toolsSyncError
  applicationId
`;

const CREATE_MCP_SERVER_MUTATION = gql`
  mutation CreateMcpServer($input: CreateMcpServerInput!) {
    createMcpServer(input: $input) {
      ${MCP_SERVER_FIELDS}
    }
  }
`;

const UPDATE_MCP_SERVER_MUTATION = gql`
  mutation UpdateMcpServer($input: UpdateMcpServerInput!) {
    updateMcpServer(input: $input) {
      ${MCP_SERVER_FIELDS}
    }
  }
`;

const SYNC_MCP_SERVER_TOOLS_MUTATION = gql`
  mutation SyncMcpServerTools($id: UUID!) {
    syncMcpServerTools(id: $id) {
      ${MCP_SERVER_FIELDS}
    }
  }
`;

const DELETE_MCP_SERVER_MUTATION = gql`
  mutation DeleteMcpServer($id: UUID!) {
    deleteMcpServer(id: $id) {
      ${MCP_SERVER_FIELDS}
    }
  }
`;

const GET_MCP_SERVER_QUERY = gql`
  query GetMcpServer($id: UUID!) {
    mcpServer(id: $id) {
      ${MCP_SERVER_FIELDS}
    }
  }
`;

export type McpServerInput = {
  name: string;
  label: string;
  url: string;
  connectionProviderId?: string | null;
  isActive?: boolean;
  signInScope?: 'USER' | 'WORKSPACE';
};

export const createMcpServer = (input: McpServerInput) =>
  makeMetadataApiRequest({
    query: CREATE_MCP_SERVER_MUTATION,
    variables: { input },
  });

export const updateMcpServer = ({
  id,
  update,
  token,
}: {
  id: string;
  update: Partial<McpServerInput>;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: UPDATE_MCP_SERVER_MUTATION,
      variables: { input: { id, update } },
    },
    token,
  );

export const syncMcpServerTools = ({
  id,
  token,
}: {
  id: string;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: SYNC_MCP_SERVER_TOOLS_MUTATION,
      variables: { id },
    },
    token,
  );

export const deleteMcpServer = ({
  id,
  token,
}: {
  id: string;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: DELETE_MCP_SERVER_MUTATION,
      variables: { id },
    },
    token,
  );

export const getMcpServer = (id: string) =>
  makeMetadataApiRequest({
    query: GET_MCP_SERVER_QUERY,
    variables: { id },
  });

const MY_CONNECTED_ACCOUNTS_QUERY = gql`
  query MyConnectedAccounts {
    myConnectedAccounts {
      id
      handle
      provider
      scope
      userWorkspaceId
      connectionProviderId
      authFailedAt
    }
  }
`;

const DELETE_CONNECTED_ACCOUNT_MUTATION = gql`
  mutation DeleteConnectedAccount($id: UUID!) {
    deleteConnectedAccount(id: $id) {
      id
    }
  }
`;

export const getMyConnectedAccounts = (token?: string) =>
  makeMetadataApiRequest({ query: MY_CONNECTED_ACCOUNTS_QUERY }, token);

export const deleteConnectedAccount = ({
  id,
  token,
}: {
  id: string;
  token?: string;
}) =>
  makeMetadataApiRequest(
    { query: DELETE_CONNECTED_ACCOUNT_MUTATION, variables: { id } },
    token,
  );

export const getMcpServerValidationErrorCodes = (responseBody: {
  errors?: {
    extensions?: {
      errors?: { mcpServer?: { errors: { code: string }[] }[] };
    };
  }[];
}): string[] =>
  (responseBody.errors ?? []).flatMap((error) =>
    (error.extensions?.errors?.mcpServer ?? []).flatMap((failedValidation) =>
      failedValidation.errors.map(({ code }) => code),
    ),
  );
