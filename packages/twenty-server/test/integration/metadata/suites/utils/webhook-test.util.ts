import http from 'http';

import { gql } from 'graphql-tag';

import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';

import { makeMetadataApiRequest } from './make-metadata-api-request.util';

const CREATE_WEBHOOK_MUTATION = gql`
  mutation CreateWebhook($input: CreateWebhookInput!) {
    createWebhook(input: $input) {
      id
      targetUrl
      operations
      description
      secret
      role {
        id
      }
    }
  }
`;

const DELETE_WEBHOOK_MUTATION = gql`
  mutation DeleteWebhook($id: UUID!) {
    deleteWebhook(id: $id) {
      id
      targetUrl
      operations
      description
      secret
    }
  }
`;

const GET_WEBHOOK_QUERY = gql`
  query GetWebhook($id: UUID!) {
    webhook(id: $id) {
      id
      targetUrl
      operations
      description
      secret
      role {
        id
      }
    }
  }
`;

const GET_WEBHOOKS_QUERY = gql`
  query GetWebhooks {
    webhooks {
      id
      targetUrl
      operations
      description
      secret
    }
  }
`;

const UPDATE_WEBHOOK_MUTATION = gql`
  mutation UpdateWebhook($input: UpdateWebhookInput!) {
    updateWebhook(input: $input) {
      id
      targetUrl
      operations
      description
      secret
      role {
        id
      }
    }
  }
`;

export type WebhookInput = {
  targetUrl: string;
  operations: string[];
  description?: string;
  secret?: string;
  roleId?: string | null;
};

export type WebhookReceiver = {
  server: http.Server;
  receivedPayloads: object[];
  receivedRequests: { headers: http.IncomingHttpHeaders; body: string }[];
  close: () => Promise<void>;
};

// A null roleId is sent as is, to exercise the missing role rejection
export const createWebhook = async ({
  input,
  token,
}: {
  input: WebhookInput;
  token?: string;
}) => {
  const roleId =
    input.roleId === undefined
      ? (await findOneRoleByLabel({ label: 'Admin' })).id
      : input.roleId;

  return makeMetadataApiRequest(
    {
      query: CREATE_WEBHOOK_MUTATION,
      variables: { input: { ...input, roleId } },
    },
    token,
  );
};

export const deleteWebhook = ({
  id,
  token,
}: {
  id: string;
  token?: string;
}) => {
  return makeMetadataApiRequest(
    {
      query: DELETE_WEBHOOK_MUTATION,
      variables: { id },
    },
    token,
  );
};

export const getWebhook = (id: string) => {
  return makeMetadataApiRequest({
    query: GET_WEBHOOK_QUERY,
    variables: { id },
  });
};

export const getWebhooks = () => {
  return makeMetadataApiRequest({
    query: GET_WEBHOOKS_QUERY,
  });
};

export const updateWebhook = ({
  input,
  token,
}: {
  input: { id: string; update: Partial<WebhookInput> };
  token?: string;
}) => {
  return makeMetadataApiRequest(
    {
      query: UPDATE_WEBHOOK_MUTATION,
      variables: { input },
    },
    token,
  );
};

export const createWebhookReceiver = (
  port: number,
): Promise<WebhookReceiver> => {
  return new Promise((resolve) => {
    const receivedPayloads: object[] = [];
    const receivedRequests: WebhookReceiver['receivedRequests'] = [];

    const server = http.createServer((req, res) => {
      let body = '';

      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        receivedRequests.push({ headers: req.headers, body });
        try {
          receivedPayloads.push(JSON.parse(body));
        } catch {
          receivedPayloads.push({ raw: body });
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      });
    });

    server.listen(port, '127.0.0.1', () => {
      resolve({
        server,
        receivedPayloads,
        receivedRequests,
        close: () =>
          new Promise<void>((resolveClose) =>
            server.close(() => resolveClose()),
          ),
      });
    });
  });
};
