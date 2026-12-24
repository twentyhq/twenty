import { isDefined } from 'twenty-sdk/utils';

type FakeRecord = { id: string; deletedAt?: string };

type FakePerson = {
  id: string;
  name?: { firstName: string; lastName: string };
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

type FakeQuery = {
  calls?: { __args: { filter: { id: { eq: string } } } };
  callParticipants?: { __args: { filter: { id: { in: string[] } } } };
  people?: { __args: { filter: { or: FakePersonFilter[] } } };
  workspaceMembers?: {
    __args: { filter: { userEmail: { ilike: string } } };
  };
};

type FakeMutation = {
  createCall?: { __args: { data: FakeRecord; upsert: boolean } };
  createCallParticipants?: { __args: { data: FakeRecord[] } };
};

const calls = new Map<string, FakeRecord>();
const callParticipants = new Map<string, FakeRecord>();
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
  people,
  workspaceMembers,
  failures,
  reset: () => {
    calls.clear();
    callParticipants.clear();
    people.length = 0;
    workspaceMembers.length = 0;
    failures.length = 0;
  },
  module: {
    CoreApiClient: class {
      query = async (query: FakeQuery) => {
        throwNextFailure();

        if (isDefined(query.calls)) {
          const deletedCalls = findRecords({
            records: calls,
            ids: [query.calls.__args.filter.id.eq],
          }).filter(({ deletedAt }) => isDefined(deletedAt));

          return { calls: toConnection(deletedCalls) };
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

        return {};
      };
    },
  },
};
