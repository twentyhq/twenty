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

const CREATE_MUTATION_BY_CALL_CHILD_COLLECTION = {
  callParticipants: 'createCallParticipants',
  callTargets: 'createCallTargets',
} as const;

type CallChildCollection =
  keyof typeof CREATE_MUTATION_BY_CALL_CHILD_COLLECTION;

type CallTargetReference = Partial<
  Pick<
    CallTargetRecord,
    'targetPersonId' | 'targetCompanyId' | 'targetOpportunityId'
  >
>;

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
    callIds,
    personId,
  }: {
    callIds: string[];
    personId: string;
  }): Promise<CallTargetRecord[]> {
    const [{ people }, { opportunities }] = await Promise.all([
      this.coreApiClient.query({
        people: {
          __args: { filter: { id: { eq: personId } }, first: 1 },
          edges: { node: { id: true, companyId: true } },
        },
      }),
      this.coreApiClient.query({
        opportunities: {
          __args: {
            filter: { pointOfContactId: { eq: personId } },
            first: RECORDS_PER_REQUEST,
          },
          edges: { node: { id: true } },
        },
      }),
    ]);

    if (!isDefined(people) || !isDefined(opportunities)) {
      throw new AlloSyncError({
        message: 'People or opportunities query returned no connection',
      });
    }

    const person: { companyId?: string | null } | undefined =
      people.edges[0]?.node;

    if (!isDefined(person)) {
      return [];
    }

    const targets: CallTargetReference[] = [
      { targetPersonId: personId },
      ...(isNonEmptyString(person.companyId)
        ? [{ targetCompanyId: person.companyId }]
        : []),
      ...opportunities.edges.map((edge: { node: { id: string } }) => ({
        targetOpportunityId: edge.node.id,
      })),
    ];

    return callIds.flatMap((callId) =>
      targets.map((target) => buildCallTarget({ callId, target })),
    );
  }

  async createMissingRecordsOrThrow({
    collection,
    records,
  }: {
    collection: CallChildCollection;
    records: CallParticipantRecord[] | CallTargetRecord[];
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

  private async createMissingRecordBatchOrThrow({
    collection,
    records,
  }: {
    collection: CallChildCollection;
    records: CallParticipantRecord[] | CallTargetRecord[];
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
      await this.coreApiClient.mutation({
        [CREATE_MUTATION_BY_CALL_CHILD_COLLECTION[collection]]: {
          __args: { data: missingRecords },
          id: true,
        },
      });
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
  private async findExistingOrTrashedRecordIdsOrThrow({
    collection,
    recordIds,
  }: {
    collection: CallChildCollection;
    recordIds: string[];
  }): Promise<Set<string>> {
    const findIdsOrThrow = async (filter: {
      id: { in: string[] };
      deletedAt?: { is: 'NOT_NULL' };
    }): Promise<string[]> => {
      const { [collection]: connection } = await this.coreApiClient.query({
        [collection]: {
          __args: { filter, first: recordIds.length },
          edges: { node: { id: true } },
        },
      });

      if (!isDefined(connection)) {
        throw new AlloSyncError({
          message: `${collection} query returned no connection`,
        });
      }

      return connection.edges.map(
        (edge: { node: { id: string } }) => edge.node.id,
      );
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
