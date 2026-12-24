import { isDefined } from 'twenty-sdk/utils';

type FakeRecord = { id: string; deletedAt?: string };

type FakePerson = {
  id: string;
  name?: { firstName: string; lastName: string };
  companyId?: string;
  phones: {
    primaryPhoneNumber: string;
    primaryPhoneCallingCode: string;
    additionalPhones?: { number: string; callingCode: string }[];
  };
};

type FakePersonFilter = {
  phones: {
    primaryPhoneNumber?: { in: string[] };
    additionalPhones?: { like: string };
  };
};

type FakeWorkspaceMember = { id: string; userEmail: string };

type FakeOpportunity = { id: string; pointOfContactId: string };

type FakeQuery = {
  calls?: {
    __args: {
      filter: {
        id: { in: string[] } | { eq: string };
        deletedAt?: { is: string };
      };
    };
  };
  callParticipants?: { __args: { filter: { id: { in: string[] } } } };
  callRecordings?: {
    __args: { filter: { id: { in: string[] } | { eq: string } } };
  };
  callTargets?: { __args: { filter: { id: { in: string[] } } } };
  opportunities?: { __args: { filter: { pointOfContactId: { eq: string } } } };
  people?: { __args: { filter: { or: FakePersonFilter[] } } };
  workspaceMembers?: {
    __args: { filter: { userEmail: { ilike: string } } };
  };
};

type FakeMutation = {
  createCall?: { __args: { data: FakeRecord; upsert: boolean } };
  createCallParticipants?: { __args: { data: FakeRecord[] } };
  createCallRecordings?: { __args: { data: FakeRecord[] } };
  updateCallRecordings?: {
    __args: { filter: { id: { eq: string } }; data: object };
  };
  updateCallRecording?: { __args: { id: string; data: object } };
  createCallTargets?: { __args: { data: FakeRecord[] } };
};

const calls = new Map<string, FakeRecord>();
const callParticipants = new Map<string, FakeRecord>();
const callRecordings = new Map<string, FakeRecord>();
const callTargets = new Map<string, FakeRecord>();
const opportunities: FakeOpportunity[] = [];
const people: FakePerson[] = [];
const workspaceMembers: FakeWorkspaceMember[] = [];
const failures: Error[] = [];

const throwNextFailure = () => {
  const failure = failures.shift();

  if (isDefined(failure)) {
    throw failure;
  }
};

const toConnection = <TNode>(nodes: TNode[]) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: false },
});

const findRecords = ({
  records,
  ids,
}: {
  records: Map<string, FakeRecord>;
  ids: string[];
}) => [...records.values()].filter(({ id }) => ids.includes(id));

const isPersonMatching = ({
  person,
  filter,
}: {
  person: Pick<FakePerson, 'phones'>;
  filter: FakePersonFilter;
}): boolean =>
  filter.phones.primaryPhoneNumber?.in.includes(
    person.phones.primaryPhoneNumber,
  ) ??
  (person.phones.additionalPhones ?? []).some(
    ({ number }) => filter.phones.additionalPhones?.like === `%"${number}"%`,
  );

const insertOrThrow = ({
  records,
  record,
}: {
  records: Map<string, FakeRecord>;
  record: FakeRecord;
}) => {
  if (records.has(record.id)) {
    throw new Error('duplicate key value violates unique constraint');
  }

  records.set(record.id, record);
};

export const fakeCoreApi = {
  calls,
  callParticipants,
  callRecordings,
  callTargets,
  opportunities,
  people,
  workspaceMembers,
  failures,
  reset: () => {
    calls.clear();
    callParticipants.clear();
    callRecordings.clear();
    callTargets.clear();
    opportunities.length = 0;
    people.length = 0;
    workspaceMembers.length = 0;
    failures.length = 0;
  },
  module: {
    CoreApiClient: class {
      query = async (query: FakeQuery) => {
        throwNextFailure();

        if (isDefined(query.calls)) {
          const { id: idFilter, deletedAt: deletedAtFilter } =
            query.calls.__args.filter;

          if ('in' in idFilter) {
            return {
              calls: toConnection(
                findRecords({ records: calls, ids: idFilter.in }),
              ),
            };
          }

          return {
            calls: toConnection(
              findRecords({ records: calls, ids: [idFilter.eq] }).filter(
                ({ deletedAt }) =>
                  isDefined(deletedAt) === isDefined(deletedAtFilter),
              ),
            ),
          };
        }

        if (isDefined(query.callParticipants)) {
          return {
            callParticipants: toConnection(
              findRecords({
                records: callParticipants,
                ids: query.callParticipants.__args.filter.id.in,
              }),
            ),
          };
        }

        if (isDefined(query.callRecordings)) {
          const { id: idFilter } = query.callRecordings.__args.filter;
          const shouldIncludeDeleted = 'in' in idFilter;

          return {
            callRecordings: toConnection(
              findRecords({
                records: callRecordings,
                ids: shouldIncludeDeleted ? idFilter.in : [idFilter.eq],
              }).filter(
                ({ deletedAt }) =>
                  shouldIncludeDeleted || !isDefined(deletedAt),
              ),
            ),
          };
        }

        if (isDefined(query.callTargets)) {
          return {
            callTargets: toConnection(
              findRecords({
                records: callTargets,
                ids: query.callTargets.__args.filter.id.in,
              }),
            ),
          };
        }

        if (isDefined(query.opportunities)) {
          const personId =
            query.opportunities.__args.filter.pointOfContactId.eq;

          return {
            opportunities: toConnection(
              opportunities.filter(
                ({ pointOfContactId }) => pointOfContactId === personId,
              ),
            ),
          };
        }

        if (isDefined(query.people)) {
          const filters = query.people.__args.filter.or;

          return {
            people: toConnection(
              people.filter((person) =>
                filters.some((filter) => isPersonMatching({ person, filter })),
              ),
            ),
          };
        }

        if (isDefined(query.workspaceMembers)) {
          const email =
            query.workspaceMembers.__args.filter.userEmail.ilike.toLowerCase();

          return {
            workspaceMembers: toConnection(
              workspaceMembers.filter(({ userEmail }) => userEmail === email),
            ),
          };
        }

        return {};
      };

      // Like Twenty, an upsert restores a deleted record
      mutation = async ({
        createCall,
        createCallParticipants,
        createCallRecordings,
        createCallTargets,
        updateCallRecording,
        updateCallRecordings,
      }: FakeMutation) => {
        throwNextFailure();

        if (createCall?.__args.upsert === true) {
          calls.set(createCall.__args.data.id, createCall.__args.data);
        } else if (isDefined(createCall)) {
          insertOrThrow({ records: calls, record: createCall.__args.data });
        }

        createCallParticipants?.__args.data.forEach((record) =>
          insertOrThrow({ records: callParticipants, record }),
        );
        createCallRecordings?.__args.data.forEach((record) =>
          insertOrThrow({ records: callRecordings, record }),
        );
        if (isDefined(updateCallRecording)) {
          const { id, data } = updateCallRecording.__args;

          callRecordings.set(id, { ...callRecordings.get(id), id, ...data });
        }

        if (isDefined(updateCallRecordings)) {
          const { filter, data } = updateCallRecordings.__args;
          const recording = callRecordings.get(filter.id.eq);

          if (isDefined(recording) && !isDefined(recording.deletedAt)) {
            callRecordings.set(recording.id, { ...recording, ...data });
          }
        }

        createCallTargets?.__args.data.forEach((record) =>
          insertOrThrow({ records: callTargets, record }),
        );

        return {};
      };
    },
  },
};
