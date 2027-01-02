import { isDefined } from 'twenty-sdk/utils';

import {
  type FakeFilter,
  isFakeRecordMatching,
} from 'src/logic-functions/services/__tests__/is-fake-record-matching';

type FakeRecord = {
  id: string;
  deletedAt?: string;
  callId?: string;
  personId?: string | null;
  title?: string;
};

type FakeUpdate = { __args: { filter: FakeFilter; data: object } };

type FakePerson = {
  id: string;
  deletedAt?: string;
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
  callParticipants?: {
    __args: { filter: FakeFilter; first: number; after?: string };
  };
  callRecordings?: {
    __args: { filter: { id: { in: string[] } | { eq: string } } };
  };
  callTargets?: { __args: { filter: { id: { in: string[] } } } };
  opportunities?: { __args: { filter: { pointOfContactId: { eq: string } } } };
  people?: {
    __args: {
      filter:
        | { id: { in: string[] } }
        | { and: FakeFilter[] }
        | { or: FakePersonFilter[] };
      first: number;
    };
  };
  workspaceMembers?: {
    __args: { filter: { userEmail: { ilike: string } } };
  };
};

type FakeMutation = {
  createPerson?: {
    __args: {
      data: Pick<FakePerson, 'id' | 'name'> & {
        phones: { primaryPhoneNumber: string };
      };
    };
  };
  createCall?: { __args: { data: FakeRecord; upsert: boolean } };
  createCallParticipants?: { __args: { data: FakeRecord[] } };
  createCallRecordings?: { __args: { data: FakeRecord[] } };
  updateCalls?: FakeUpdate;
  updateCallParticipants?: FakeUpdate;
  updateCallRecordings?: FakeUpdate;
  updatePeople?: {
    __args: {
      filter: FakeFilter;
      data: { phones: { primaryPhoneNumber: string } };
    };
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
const personCreationFailures: Error[] = [];
const personUpdateFailures: Error[] = [];
const personUpdateLostResponses: Error[] = [];

const toStoredPhones = ({
  primaryPhoneNumber,
}: {
  primaryPhoneNumber: string;
}) => ({
  primaryPhoneNumber: primaryPhoneNumber.replace('+', ''),
  primaryPhoneCallingCode: '',
});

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

const findUndeletedCall = (callId: string | undefined) =>
  [...calls.values()].find(
    ({ id, deletedAt }) => id === callId && !isDefined(deletedAt),
  );

const updateRecords = ({
  records,
  update,
}: {
  records: Map<string, FakeRecord>;
  update: FakeUpdate | undefined;
}) => {
  if (!isDefined(update)) {
    return;
  }

  const { filter, data } = update.__args;

  for (const record of records.values()) {
    if (
      !isDefined(record.deletedAt) &&
      isFakeRecordMatching({ record, filter })
    ) {
      records.set(record.id, { ...record, ...data });
    }
  }
};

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
  personCreationFailures,
  personUpdateFailures,
  personUpdateLostResponses,
  reset: () => {
    calls.clear();
    callParticipants.clear();
    callRecordings.clear();
    callTargets.clear();
    opportunities.length = 0;
    people.length = 0;
    workspaceMembers.length = 0;
    failures.length = 0;
    personCreationFailures.length = 0;
    personUpdateFailures.length = 0;
    personUpdateLostResponses.length = 0;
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
          const { filter, first, after } = query.callParticipants.__args;
          const matchingParticipants = [...callParticipants.values()]
            .map((participant) => ({
              ...participant,
              call: findUndeletedCall(participant.callId),
              person: people.find(({ id }) => id === participant.personId),
            }))
            .filter((record) => isFakeRecordMatching({ record, filter }));
          const start =
            matchingParticipants.findIndex(({ id }) => id === after) + 1;
          const page = matchingParticipants.slice(start, start + first);

          return {
            callParticipants: {
              ...toConnection(page),
              pageInfo: {
                hasNextPage: matchingParticipants.length > start + first,
                endCursor: page[page.length - 1]?.id,
              },
            },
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
          const { filter: peopleFilter } = query.people.__args;

          if ('id' in peopleFilter) {
            return {
              people: toConnection(
                people.filter(({ id }) => peopleFilter.id.in.includes(id)),
              ),
            };
          }

          if ('and' in peopleFilter) {
            return {
              people: toConnection(
                people
                  .filter(
                    (person) =>
                      !isDefined(person.deletedAt) &&
                      isFakeRecordMatching({
                        record: person,
                        filter: peopleFilter,
                      }),
                  )
                  .slice(0, query.people.__args.first),
              ),
            };
          }

          const filters = peopleFilter.or;

          return {
            people: toConnection(
              people.filter(
                (person) =>
                  !isDefined(person.deletedAt) &&
                  filters.some((filter) =>
                    isPersonMatching({ person, filter }),
                  ),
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
        createPerson,
        updateCallParticipants,
        updateCallRecording,
        updateCallRecordings,
        updateCalls,
        updatePeople,
      }: FakeMutation) => {
        throwNextFailure();

        if (isDefined(updatePeople)) {
          const { filter, data } = updatePeople.__args;
          const failure = personUpdateFailures.shift();

          if (isDefined(failure)) {
            throw failure;
          }

          const updatedPeople = people.filter((person) =>
            isFakeRecordMatching({ record: person, filter }),
          );

          updatedPeople.forEach((person) => {
            person.phones = toStoredPhones(data.phones);
          });

          const lostResponse = personUpdateLostResponses.shift();

          if (isDefined(lostResponse)) {
            throw lostResponse;
          }

          return { updatePeople: updatedPeople.map(({ id }) => ({ id })) };
        }

        if (isDefined(createPerson)) {
          const { phones, ...person } = createPerson.__args.data;
          const failure = personCreationFailures.shift();

          if (isDefined(failure)) {
            throw failure;
          }

          if (people.some(({ id }) => id === person.id)) {
            throw new Error('duplicate key value violates unique constraint');
          }

          people.push({
            ...person,
            phones: toStoredPhones(phones),
          });
        }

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

        updateRecords({ records: calls, update: updateCalls });
        updateRecords({
          records: callParticipants,
          update: updateCallParticipants,
        });
        updateRecords({
          records: callRecordings,
          update: updateCallRecordings,
        });

        createCallTargets?.__args.data.forEach((record) =>
          insertOrThrow({ records: callTargets, record }),
        );

        return {};
      };
    },
  },
};
