import { isDefined } from 'twenty-sdk/utils';

type LinkRecord = {
  id: string;
  name?: string;
  googleChatUserId?: string;
  email?: string;
  workspaceMemberId?: string | null;
};

type RequestRecord = {
  id: string;
  status: string;
  updatedAt: string;
  name?: string;
  googleChatSpaceName?: string;
  googleChatMessageName?: string;
  googleChatUserId?: string;
  workspaceMemberId?: string;
  requestText?: { markdown: string | null };
  responseText?: { markdown: string | null };
  errorMessage?: string;
};

type EqualityFilter = Record<string, { eq: string }>;

type RequestFilter = {
  googleChatSpaceName?: { eq: string };
  googleChatMessageName?: { eq: string };
  workspaceMemberId?: { eq: string };
  status?: { in: string[] };
};

type RequestClaimFilter = {
  and: [
    { id: { eq: string } },
    {
      or: [
        { status: { eq: string } },
        { status: { eq: string }; updatedAt: { lt: string } },
      ];
    },
  ];
};

const LINK_FILTER_FIELDS: (keyof LinkRecord)[] = [
  'id',
  'googleChatUserId',
  'workspaceMemberId',
];

type FakeQuery = {
  googleChatAssistantRequests?: {
    __args: { filter: RequestFilter; first: number };
  };
  googleChatUserLinks?: { __args: { filter: EqualityFilter } };
  workspaceMembers?: { __args: { filter: { userEmail: { ilike: string } } } };
};

type FakeMutation = {
  createGoogleChatUserLink?: { __args: { data: Omit<LinkRecord, 'id'> } };
  createGoogleChatAssistantRequest?: {
    __args: { data: Omit<RequestRecord, 'id' | 'status' | 'updatedAt'> };
  };
  updateGoogleChatAssistantRequests?: {
    __args: {
      data: Partial<RequestRecord>;
      filter: RequestClaimFilter;
    };
  };
  updateGoogleChatAssistantRequest?: {
    __args: { id: string; data: Partial<RequestRecord> };
  };
};

const toConnection = <TNode>(nodes: TNode[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false, endCursor: null },
});

export const createCoreClientFake = ({
  members,
}: {
  members: { id: string; userEmail: string }[];
}) => {
  const links: LinkRecord[] = [];
  const requests: RequestRecord[] = [];
  const state = { links, requests };

  return {
    state,
    client: {
      query: async (query: FakeQuery) => {
        if (isDefined(query.googleChatAssistantRequests)) {
          const { filter, first } = query.googleChatAssistantRequests.__args;

          return {
            googleChatAssistantRequests: toConnection(
              state.requests
                .filter(
                  (request) =>
                    (!isDefined(filter.googleChatSpaceName) ||
                      request.googleChatSpaceName ===
                        filter.googleChatSpaceName.eq) &&
                    (!isDefined(filter.googleChatMessageName) ||
                      request.googleChatMessageName ===
                        filter.googleChatMessageName.eq) &&
                    (!isDefined(filter.workspaceMemberId) ||
                      request.workspaceMemberId ===
                        filter.workspaceMemberId.eq) &&
                    (!isDefined(filter.status) ||
                      filter.status.in.includes(request.status)),
                )
                .reverse()
                .slice(0, first),
            ),
          };
        }

        if (isDefined(query.workspaceMembers)) {
          const email = query.workspaceMembers.__args.filter.userEmail.ilike;

          return {
            workspaceMembers: toConnection(
              members
                .filter(
                  (member) =>
                    member.userEmail.toLowerCase() === email.toLowerCase(),
                )
                .map(({ id }) => ({ id })),
            ),
          };
        }

        const filter = query.googleChatUserLinks?.__args.filter ?? {};

        return {
          googleChatUserLinks: toConnection(
            state.links.filter((link) =>
              LINK_FILTER_FIELDS.every(
                (field) =>
                  !isDefined(filter[field]) || link[field] === filter[field].eq,
              ),
            ),
          ),
        };
      },
      mutation: async (mutation: FakeMutation) => {
        if (isDefined(mutation.createGoogleChatUserLink)) {
          const { data } = mutation.createGoogleChatUserLink.__args;

          if (
            state.links.some(
              (link) => link.googleChatUserId === data.googleChatUserId,
            )
          ) {
            throw new Error('duplicate key value violates unique constraint');
          }

          state.links.push({ id: `link-${state.links.length + 1}`, ...data });
        }

        if (isDefined(mutation.createGoogleChatAssistantRequest)) {
          const { data } = mutation.createGoogleChatAssistantRequest.__args;

          if (
            state.requests.some(
              (request) =>
                request.googleChatSpaceName === data.googleChatSpaceName &&
                request.googleChatMessageName === data.googleChatMessageName,
            )
          ) {
            throw new Error('duplicate key value violates unique constraint');
          }

          const id = `request-${state.requests.length + 1}`;

          state.requests.push({
            id,
            status: 'PENDING',
            updatedAt: new Date().toISOString(),
            ...data,
          });

          return { createGoogleChatAssistantRequest: { id } };
        }

        if (isDefined(mutation.updateGoogleChatAssistantRequests)) {
          const { data, filter } =
            mutation.updateGoogleChatAssistantRequests.__args;
          const [{ id }, { or }] = filter.and;
          const claimed = state.requests.filter(
            (request) =>
              request.id === id.eq &&
              (request.status === 'PENDING' ||
                (request.status === 'PROCESSING' &&
                  request.updatedAt < or[1].updatedAt.lt)),
          );

          for (const request of claimed) {
            Object.assign(request, data, {
              updatedAt: new Date().toISOString(),
            });
          }

          return {
            updateGoogleChatAssistantRequests: claimed.map(({ id }) => ({
              id,
            })),
          };
        }

        if (isDefined(mutation.updateGoogleChatAssistantRequest)) {
          const { id, data } = mutation.updateGoogleChatAssistantRequest.__args;
          const request = state.requests.find(
            (candidate) => candidate.id === id,
          );

          if (isDefined(request)) {
            Object.assign(request, data, {
              updatedAt: new Date().toISOString(),
            });
          }
        }

        return {};
      },
    },
  };
};
