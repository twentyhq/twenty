import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import { AlloPersonMatchingService } from 'src/logic-functions/services/allo-person-matching.service';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  type CallParticipantRecord,
  type CallSyncFields,
  type CallTargetRecord,
} from 'src/logic-functions/types/call-sync-fields.type';
import { buildAlloCallParticipants } from 'src/logic-functions/utils/build-allo-call-participants.util';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';

const RECORDS_PER_REQUEST = 200;

type CallUpsertOutcome = 'CREATED' | 'UPDATED' | 'SKIPPED_DELETED';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome;
  createdParticipantCount: number;
  createdTargetCount: number;
};

export const getAlloCallId = (alloCallId: string): string =>
  computeAlloRecordId(`call:${alloCallId}`);

const CREATE_MUTATION_BY_CALL_CHILD_COLLECTION = {
  callParticipants: 'createCallParticipants',
  callTargets: 'createCallTargets',
} as const;

type CallChildCollection =
  keyof typeof CREATE_MUTATION_BY_CALL_CHILD_COLLECTION;

type PersonName = { firstName?: string | null; lastName?: string | null };

type CallFilter = {
  id: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

export class AlloCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly personMatchingService = new AlloPersonMatchingService();
  private readonly applicationId: string;

  constructor() {
    const applicationId = process.env.APPLICATION_ID;

    if (!isNonEmptyString(applicationId)) {
      throw new Error(
        'APPLICATION_ID is missing from the logic function runtime',
      );
    }

    this.applicationId = applicationId;
  }

  async syncCallOrThrow({
    call,
    answeredAt,
  }: {
    call: AlloCallCompletedEvent;
    answeredAt?: string;
  }): Promise<AlloCallSyncResult & { personName: string | null }> {
    const callId = getAlloCallId(call.id);
    const externalParty = getAlloCallExternalParty(call);
    const [personId, workspaceMemberId] = await Promise.all([
      this.personMatchingService.findOrCreatePersonIdOrThrow({
        phoneNumber: externalParty.number,
        name: externalParty.name,
        isNameMatchingEnabled:
          process.env[ALLO_APPLICATION_VARIABLE_KEYS.nameMatchingEnabled] !==
          'false',
        canCreatePerson: this.canCreatePerson(call),
      }),
      this.personMatchingService.findWorkspaceMemberIdByEmailOrThrow(
        call.userEmail,
      ),
    ]);
    const personName = isDefined(personId)
      ? await this.findPersonNameOrThrow(personId)
      : null;
    const outcome = await this.upsertCallOrThrow({
      callId,
      fields: {
        ...buildAlloCallSyncFields({
          call,
          applicationId: this.applicationId,
          personName,
        }),
        ...(isNonEmptyString(answeredAt) && { answeredAt }),
      },
    });

    if (outcome === 'SKIPPED_DELETED') {
      return {
        outcome,
        createdParticipantCount: 0,
        createdTargetCount: 0,
        personName,
      };
    }

    const createdParticipantCount = await this.createMissingRecordsOrThrow({
      collection: 'callParticipants',
      records: buildAlloCallParticipants({
        call,
        callId,
        personId,
        workspaceMemberId,
      }),
    });
    const createdTargetCount = isDefined(personId)
      ? await this.createMissingRecordsOrThrow({
          collection: 'callTargets',
          records: await this.buildCallTargetsOrThrow({ callId, personId }),
        })
      : 0;

    return {
      outcome,
      createdParticipantCount,
      createdTargetCount,
      personName,
    };
  }

  private async findPersonNameOrThrow(
    personId: string,
  ): Promise<string | null> {
    const { people } = await this.coreApiClient.query({
      people: {
        __args: { filter: { id: { eq: personId } }, first: 1 },
        edges: {
          node: { id: true, name: { firstName: true, lastName: true } },
        },
      },
    });

    if (!isDefined(people)) {
      throw new Error('People query returned no connection');
    }

    const name: PersonName | undefined = people.edges[0]?.node.name;
    const fullName = [name?.firstName, name?.lastName]
      .filter(isNonEmptyString)
      .join(' ')
      .trim();

    return isNonEmptyString(fullName) ? fullName : null;
  }

  // Same targets core gives emails and meetings: the person, their company and their opportunities
  private async buildCallTargetsOrThrow({
    callId,
    personId,
  }: {
    callId: string;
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
      throw new Error('People or opportunities query returned no connection');
    }

    const person: { companyId?: string | null } | undefined =
      people.edges[0]?.node;

    if (!isDefined(person)) {
      return [];
    }

    const buildTarget = (
      target: Partial<
        Pick<
          CallTargetRecord,
          'targetPersonId' | 'targetCompanyId' | 'targetOpportunityId'
        >
      >,
    ): CallTargetRecord => ({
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

    return [
      buildTarget({ targetPersonId: personId }),
      ...(isNonEmptyString(person.companyId)
        ? [buildTarget({ targetCompanyId: person.companyId })]
        : []),
      ...opportunities.edges.map((edge: { node: { id: string } }) =>
        buildTarget({ targetOpportunityId: edge.node.id }),
      ),
    ];
  }

  private canCreatePerson(call: AlloCallCompletedEvent): boolean {
    switch (process.env[ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy]) {
      case ALLO_CONTACT_CREATION_POLICY.none:
        return false;
      case ALLO_CONTACT_CREATION_POLICY.outboundAndInbound:
        return true;
      default:
        return call.type === 'OUTBOUND';
    }
  }

  private async upsertCallOrThrow({
    callId,
    fields,
  }: {
    callId: string;
    fields: CallSyncFields;
  }): Promise<CallUpsertOutcome> {
    if (
      await this.doesCallMatchOrThrow({
        id: { eq: callId },
        deletedAt: { is: 'NOT_NULL' },
      })
    ) {
      return 'SKIPPED_DELETED';
    }

    if (await this.doesCallMatchOrThrow({ id: { eq: callId } })) {
      await this.updateCallOrThrow({ callId, fields });

      return 'UPDATED';
    }

    try {
      await this.coreApiClient.mutation({
        createCall: {
          __args: { data: { id: callId, ...fields } },
          id: true,
        },
      });

      return 'CREATED';
    } catch (error) {
      const wasCreatedConcurrently = await this.doesCallMatchOrThrow({
        id: { eq: callId },
      });

      if (!wasCreatedConcurrently) {
        throw error;
      }

      await this.updateCallOrThrow({ callId, fields });

      return 'UPDATED';
    }
  }

  private async doesCallMatchOrThrow(filter: CallFilter): Promise<boolean> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: { filter, first: 1 },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new Error('Calls query returned no connection');
    }

    return isNonEmptyArray(calls.edges);
  }

  private async updateCallOrThrow({
    callId,
    fields,
  }: {
    callId: string;
    fields: CallSyncFields;
  }): Promise<void> {
    await this.coreApiClient.mutation({
      updateCall: {
        __args: { id: callId, data: fields },
        id: true,
      },
    });
  }

  private async createMissingRecordsOrThrow({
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
        throw new Error(`${collection} query returned no connection`);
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
