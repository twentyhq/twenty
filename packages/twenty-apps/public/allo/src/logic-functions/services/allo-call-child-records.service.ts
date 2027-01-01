import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import {
  type CallParticipantRecord,
  type CallTargetRecord,
} from 'src/logic-functions/types/call-sync-fields.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

const RECORDS_PER_REQUEST = 200;

type ExistingRecordFilter = {
  id: { in: string[] };
  deletedAt?: { is: 'NOT_NULL' };
};

type CallChildCollection<TRecord> = {
  name: 'callParticipants' | 'callTargets';
  fetchExisting: (
    filter: ExistingRecordFilter,
  ) => Promise<{ edges: { node: { id: string } }[] } | null | undefined>;
  create: (records: TRecord[]) => Promise<void>;
};

type CallTargetReference = Partial<
  Pick<
    CallTargetRecord,
    'targetPersonId' | 'targetCompanyId' | 'targetOpportunityId'
  >
>;

type PersonNode = { id: string; companyId?: string | null };

type OpportunityNode = { id: string; pointOfContactId?: string | null };

type Connection<TNode> = {
  edges: { node: TNode }[];
  pageInfo: { hasNextPage: boolean; endCursor?: string | null };
};

const buildCallTarget = ({
  callId,
  target,
}: {
  callId: string;
  target: CallTargetReference;
}): CallTargetRecord => ({
  id: computeAlloRecordId(
    `call-target:${callId}:${target.targetPersonId ?? ''}:${target.targetCompanyId ?? ''}:${target.targetOpportunityId ?? ''}`,
  ),
  callId,
  targetPersonId: null,
  targetCompanyId: null,
  targetOpportunityId: null,
  ...target,
  isAutomaticallyAssigned: true,
  isManuallyAssigned: false,
});

export class AlloCallChildRecordsService {
  private readonly coreApiClient = new CoreApiClient();

  // Same targets core gives emails and meetings: the person, their company and their opportunities
  async buildCallTargetsOrThrow({
    callIdsByPersonId,
  }: {
    callIdsByPersonId: Map<string, string[]>;
  }): Promise<CallTargetRecord[]> {
    const personIds = [...callIdsByPersonId.keys()];

    if (!isNonEmptyArray(personIds)) {
      return [];
    }

    const [people, opportunities] = await Promise.all([
      this.findAllNodesOrThrow<PersonNode>({
        collection: 'people',
        fetchPage: async (after) => {
          const { people } = await this.coreApiClient.query({
            people: {
              __args: {
                filter: { id: { in: personIds } },
                first: RECORDS_PER_REQUEST,
                ...(isDefined(after) ? { after } : {}),
              },
              edges: { node: { id: true, companyId: true } },
              pageInfo: { hasNextPage: true, endCursor: true },
            },
          });

          return people;
        },
        after: undefined,
      }),
      this.findAllNodesOrThrow<OpportunityNode>({
        collection: 'opportunities',
        fetchPage: async (after) => {
          const { opportunities } = await this.coreApiClient.query({
            opportunities: {
              __args: {
                filter: { pointOfContactId: { in: personIds } },
                first: RECORDS_PER_REQUEST,
                ...(isDefined(after) ? { after } : {}),
              },
              edges: { node: { id: true, pointOfContactId: true } },
              pageInfo: { hasNextPage: true, endCursor: true },
            },
          });

          return opportunities;
        },
        after: undefined,
      }),
    ]);

    const opportunityIdsByPersonId = new Map<string, string[]>();

    for (const { id, pointOfContactId } of opportunities) {
      if (!isNonEmptyString(pointOfContactId)) {
        continue;
      }

      opportunityIdsByPersonId.set(pointOfContactId, [
        ...(opportunityIdsByPersonId.get(pointOfContactId) ?? []),
        id,
      ]);
    }

    return people.flatMap((person) => {
      const targets: CallTargetReference[] = [
        { targetPersonId: person.id },
        ...(isNonEmptyString(person.companyId)
          ? [{ targetCompanyId: person.companyId }]
          : []),
        ...(opportunityIdsByPersonId.get(person.id) ?? []).map(
          (opportunityId) => ({ targetOpportunityId: opportunityId }),
        ),
      ];

      return (callIdsByPersonId.get(person.id) ?? []).flatMap((callId) =>
        targets.map((target) => buildCallTarget({ callId, target })),
      );
    });
  }

  private async findAllNodesOrThrow<TNode>({
    collection,
    fetchPage,
    after,
  }: {
    collection: 'people' | 'opportunities';
    fetchPage: (
      after: string | undefined,
    ) => Promise<Connection<TNode> | null | undefined>;
    after: string | undefined;
  }): Promise<TNode[]> {
    const connection = await fetchPage(after);

    if (!isDefined(connection)) {
      throw new AlloSyncError({
        message: `${collection} query returned no connection`,
      });
    }

    const nodes = connection.edges.map(({ node }) => node);
    const { hasNextPage, endCursor } = connection.pageInfo;

    if (!hasNextPage) {
      return nodes;
    }

    if (!isNonEmptyString(endCursor)) {
      throw new AlloSyncError({
        message: `${collection} query has a next page but no cursor`,
      });
    }

    return [
      ...nodes,
      ...(await this.findAllNodesOrThrow({
        collection,
        fetchPage,
        after: endCursor,
      })),
    ];
  }

  async createMissingCallParticipantsOrThrow(
    records: CallParticipantRecord[],
  ): Promise<number> {
    return this.createMissingRecordsOrThrow({
      records,
      collection: {
        name: 'callParticipants',
        fetchExisting: async (filter) => {
          const { callParticipants } = await this.coreApiClient.query({
            callParticipants: {
              __args: { filter, first: filter.id.in.length },
              edges: { node: { id: true } },
            },
          });

          return callParticipants;
        },
        create: async (missingRecords) => {
          await this.coreApiClient.mutation({
            createCallParticipants: {
              __args: { data: missingRecords },
              id: true,
            },
          });
        },
      },
    });
  }

  async createMissingCallTargetsOrThrow(
    records: CallTargetRecord[],
  ): Promise<number> {
    return this.createMissingRecordsOrThrow({
      records,
      collection: {
        name: 'callTargets',
        fetchExisting: async (filter) => {
          const { callTargets } = await this.coreApiClient.query({
            callTargets: {
              __args: { filter, first: filter.id.in.length },
              edges: { node: { id: true } },
            },
          });

          return callTargets;
        },
        create: async (missingRecords) => {
          await this.coreApiClient.mutation({
            createCallTargets: { __args: { data: missingRecords }, id: true },
          });
        },
      },
    });
  }

  private async createMissingRecordsOrThrow<TRecord extends { id: string }>({
    collection,
    records,
  }: {
    collection: CallChildCollection<TRecord>;
    records: TRecord[];
  }): Promise<number> {
    let createdCount = 0;

    for (let start = 0; start < records.length; start += RECORDS_PER_REQUEST) {
      createdCount += await this.createMissingRecordBatchOrThrow({
        collection,
        records: records.slice(start, start + RECORDS_PER_REQUEST),
      });
    }

    return createdCount;
  }

  private async createMissingRecordBatchOrThrow<
    TRecord extends { id: string },
  >({
    collection,
    records,
  }: {
    collection: CallChildCollection<TRecord>;
    records: TRecord[];
  }): Promise<number> {
    const recordIds = records.map((record) => record.id);
    const existingIds = await this.findExistingOrTrashedRecordIdsOrThrow({
      collection,
      recordIds,
    });
    const missingRecords = records.filter(
      (record) => !existingIds.has(record.id),
    );

    if (!isNonEmptyArray(missingRecords)) {
      return 0;
    }

    try {
      await collection.create(missingRecords);
    } catch (error) {
      const idsAfterFailure = await this.findExistingOrTrashedRecordIdsOrThrow({
        collection,
        recordIds,
      });

      if (!missingRecords.every((record) => idsAfterFailure.has(record.id))) {
        throw error;
      }

      return 0;
    }

    return missingRecords.length;
  }

  // Trashed records count as existing, so a late delivery never brings them back
  private async findExistingOrTrashedRecordIdsOrThrow<TRecord>({
    collection,
    recordIds,
  }: {
    collection: CallChildCollection<TRecord>;
    recordIds: string[];
  }): Promise<Set<string>> {
    const findIdsOrThrow = async (
      filter: ExistingRecordFilter,
    ): Promise<string[]> => {
      const connection = await collection.fetchExisting(filter);

      if (!isDefined(connection)) {
        throw new AlloSyncError({
          message: `${collection.name} query returned no connection`,
        });
      }

      return connection.edges.map(({ node }) => node.id);
    };
    const [activeIds, trashedIds] = await Promise.all([
      findIdsOrThrow({ id: { in: recordIds } }),
      findIdsOrThrow({
        id: { in: recordIds },
        deletedAt: { is: 'NOT_NULL' },
      }),
    ]);

    return new Set([...activeIds, ...trashedIds]);
  }
}
