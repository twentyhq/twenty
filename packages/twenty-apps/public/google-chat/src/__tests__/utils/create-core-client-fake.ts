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

type RequestLateClaimFilter = {
  id: { eq: string };
  status: { eq: string };
};

const LINK_FILTER_FIELDS: (keyof LinkRecord)[] = [
  'id',
  'googleChatUserId',
  'workspaceMemberId',
];

const RECORD_QUERY_FIELDS = ['people', 'companies', 'opportunities'] as const;

type RecordQuery = { __args: { filter: { id: { eq: string } } } };

type FakeQuery = Partial<
  Record<(typeof RECORD_QUERY_FIELDS)[number], RecordQuery>
> & {
  googleChatAssistantRequests?: {
    __args: { filter: RequestFilter; first: number };
  };
  googleChatUserLinks?: { __args: { filter: EqualityFilter } };
  workspaceMembers?: { __args: { filter: { userEmail: { ilike: string } } } };
};

type FakeMutation = {
  createGoogleChatUserLink?: { __args: { data: Omit<LinkRecord, 'id'> } };
  destroyGoogleChatUserLink?: { __args: { id: string } };
  createGoogleChatAssistantRequest?: {
    __args: { data: Omit<RequestRecord, 'id' | 'status' | 'updatedAt'> };
  };
  updateGoogleChatAssistantRequests?: {
    __args: {
      data: Partial<RequestRecord>;
      filter: RequestClaimFilter | RequestLateClaimFilter;
    };
  };
  updateGoogleChatAssistantRequest?: {
    __args: { id: string; data: Partial<RequestRecord> };
  };
};

type FakeRecords = Partial<
  Record<
    (typeof RECORD_QUERY_FIELDS)[number],
    ({ id: string } & Record<string, unknown>)[]
  >
>;

const toConnection = <TNode>(nodes: TNode[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false, endCursor: null },
});

export const createCoreClientFake = ({
  members = [],
  links = [],
  records = {},
}: {
  members?: { id: string; userEmail: string }[];
  links?: LinkRecord[];
  records?: FakeRecords;
} = {}) => {
  const requests: RequestRecord[] = [];
  const state = { links: [...links], requests };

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

        for (const queryField of RECORD_QUERY_FIELDS) {
          const recordId = query[queryField]?.__args.filter.id.eq;

          if (isDefined(recordId)) {
            return {
              [queryField]: toConnection(
                (records[queryField] ?? []).filter(
                  (record) => record.id === recordId,
                ),
              ),
            };
          }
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

        if (isDefined(mutation.destroyGoogleChatUserLink)) {
          const { id } = mutation.destroyGoogleChatUserLink.__args;

          state.links = state.links.filter((link) => link.id !== id);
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
          const claimed = state.requests.filter((request) => {
            if (!('and' in filter)) {
              return (
                request.id === filter.id.eq &&
                request.status === filter.status.eq
              );
            }

            const [{ id }, { or }] = filter.and;

            return (
              request.id === id.eq &&
              (request.status === 'PENDING' ||
                (request.status === 'PROCESSING' &&
                  request.updatedAt < or[1].updatedAt.lt))
            );
          });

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
