import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type PhonesMetadata } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const NO_PHONES: PhonesMetadata = {
  primaryPhoneNumber: '',
  primaryPhoneCountryCode: 'FR',
  primaryPhoneCallingCode: '',
  additionalPhones: [],
};

const toFrenchPhones = (nationalNumber: string): PhonesMetadata => ({
  ...NO_PHONES,
  primaryPhoneNumber: nationalNumber,
  primaryPhoneCallingCode: '+33',
});

type CallTarget = {
  id: string;
  targetPersonId: string;
  isAutomaticallyAssigned: boolean;
  isManuallyAssigned: boolean;
};

describe('call participant matching (e2e)', () => {
  const personIds: string[] = [];
  const callIds: string[] = [];

  const createRecord = async ({
    objectMetadataSingularName,
    input,
  }: {
    objectMetadataSingularName: string;
    input: object;
  }) => {
    const id = v4();
    const response = await createOneOperation({
      objectMetadataSingularName,
      input: { id, ...input },
    });

    expect(response.errors).toBeUndefined();

    return id;
  };

  const createPerson = async ({
    firstName,
    phones,
  }: {
    firstName: string;
    phones: PhonesMetadata;
  }) => {
    const id = await createRecord({
      objectMetadataSingularName: 'person',
      input: { name: { firstName }, phones },
    });

    personIds.push(id);

    return id;
  };

  const updatePersonPhones = async ({
    personId,
    phones,
  }: {
    personId: string;
    phones: PhonesMetadata;
  }) => {
    const response = await makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: 'person',
        recordId: personId,
        gqlFields: 'id',
        data: { phones },
      }),
    );

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();
  };

  const destroyPerson = async ({ personId }: { personId: string }) => {
    const response = await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'person',
        recordId: personId,
        gqlFields: 'id',
      }),
    );

    expect(response.body.errors).toBeUndefined();
    personIds.splice(personIds.indexOf(personId), 1);
    await waitForAllJobsToFinish();
  };

  const createCallWithParticipant = async (participant: {
    handle: string;
    personId?: string;
    workspaceMemberId?: string;
  }) => {
    const callId = await createRecord({
      objectMetadataSingularName: 'call',
      input: { title: 'Call', direction: 'INBOUND', status: 'ANSWERED' },
    });

    callIds.push(callId);

    const participantId = await createRecord({
      objectMetadataSingularName: 'callParticipant',
      input: { callId, role: 'FROM', ...participant },
    });

    await waitForAllJobsToFinish();

    return { callId, participantId };
  };

  const findParticipant = async ({
    participantId,
  }: {
    participantId: string;
  }): Promise<{ handle: string; personId: string | null }> => {
    const [participant] = await globalThis.testDataSource.query(
      `SELECT handle, "personId" FROM "${WORKSPACE_SCHEMA}"."callParticipant" WHERE id = $1`,
      [participantId],
    );

    return participant;
  };

  const findParticipantPersonId = async ({
    participantId,
  }: {
    participantId: string;
  }) => (await findParticipant({ participantId })).personId;

  const findPersonTargets = async ({
    callId,
  }: {
    callId: string;
  }): Promise<CallTarget[]> =>
    globalThis.testDataSource.query(
      `SELECT id, "targetPersonId", "isAutomaticallyAssigned", "isManuallyAssigned"
         FROM "${WORKSPACE_SCHEMA}"."callTarget"
        WHERE "callId" = $1 AND "targetPersonId" IS NOT NULL AND "deletedAt" IS NULL`,
      [callId],
    );

  const findTargetPersonIds = async ({ callId }: { callId: string }) =>
    (await findPersonTargets({ callId })).map(
      ({ targetPersonId }) => targetPersonId,
    );

  afterAll(async () => {
    for (const table of ['callParticipant', 'callTarget']) {
      await globalThis.testDataSource.query(
        `DELETE FROM "${WORKSPACE_SCHEMA}"."${table}" WHERE "callId" = ANY($1)`,
        [callIds],
      );
    }
    await globalThis.testDataSource.query(
      `DELETE FROM "${WORKSPACE_SCHEMA}"."call" WHERE id = ANY($1)`,
      [callIds],
    );

    for (const personId of [...personIds]) {
      await destroyPerson({ personId });
    }
  });

  it('links a new participant to the person whose primary phone it is, in any format, and targets the call', async () => {
    const adaId = await createPerson({
      firstName: 'Ada',
      phones: toFrenchPhones('731425864'),
    });

    const { callId, participantId } = await createCallWithParticipant({
      handle: '+33 7 31 42 58 64',
    });

    expect(await findParticipant({ participantId })).toEqual({
      handle: '+33731425864',
      personId: adaId,
    });
    expect(await findTargetPersonIds({ callId })).toEqual([adaId]);
  });

  it('stores a handle without digits as written and leaves it unlinked', async () => {
    const { callId, participantId } = await createCallWithParticipant({
      handle: 'anonymous',
    });

    expect(await findParticipant({ participantId })).toEqual({
      handle: 'anonymous',
      personId: null,
    });
    expect(await findTargetPersonIds({ callId })).toEqual([]);
  });

  it('stores an edited handle canonical, so a person who gains that phone later is linked', async () => {
    const { participantId } = await createCallWithParticipant({
      handle: 'anonymous',
    });
    const response = await makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: 'callParticipant',
        recordId: participantId,
        gqlFields: 'id',
        data: { handle: '+33 7 05 17 28 39' },
      }),
    );

    expect(response.body.errors).toBeUndefined();

    const hedyId = await createPerson({
      firstName: 'Hedy',
      phones: toFrenchPhones('705172839'),
    });

    await waitForAllJobsToFinish();

    expect(await findParticipant({ participantId })).toEqual({
      handle: '+33705172839',
      personId: hedyId,
    });
  });

  it('links a new participant on an additional phone', async () => {
    const graceId = await createPerson({
      firstName: 'Grace',
      phones: {
        ...NO_PHONES,
        additionalPhones: [
          { number: '2025550147', callingCode: '+1', countryCode: 'US' },
        ],
      },
    });

    const { participantId } = await createCallWithParticipant({
      handle: '+12025550147',
    });

    expect(await findParticipantPersonId({ participantId })).toBe(graceId);
  });

  it('keeps a personId the creator passed and targets that person', async () => {
    const katherineId = await createPerson({
      firstName: 'Katherine',
      phones: NO_PHONES,
    });

    await createPerson({
      firstName: 'Dorothy',
      phones: toFrenchPhones('748159263'),
    });

    const { callId, participantId } = await createCallWithParticipant({
      handle: '+33748159263',
      personId: katherineId,
    });

    expect(await findParticipantPersonId({ participantId })).toBe(katherineId);
    expect(await findTargetPersonIds({ callId })).toEqual([katherineId]);
  });

  it('leaves a participant linked to a member without a person when no person has the phone', async () => {
    const { callId, participantId } = await createCallWithParticipant({
      handle: '+33703926481',
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    });

    expect(await findParticipantPersonId({ participantId })).toBeNull();
    expect(await findTargetPersonIds({ callId })).toEqual([]);
  });

  it('links a participant linked to a member to the person with that phone', async () => {
    const radiaId = await createPerson({
      firstName: 'Radia',
      phones: toFrenchPhones('759263741'),
    });

    const { callId, participantId } = await createCallWithParticipant({
      handle: '+33759263741',
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    });

    expect(await findParticipantPersonId({ participantId })).toBe(radiaId);
    expect(await findTargetPersonIds({ callId })).toEqual([radiaId]);
  });

  it('links the oldest person when two people share the phone', async () => {
    const olderId = await createPerson({
      firstName: 'Older',
      phones: toFrenchPhones('762841953'),
    });

    await createPerson({
      firstName: 'Newer',
      phones: toFrenchPhones('762841953'),
    });

    const { participantId } = await createCallWithParticipant({
      handle: '+33762841953',
    });

    expect(await findParticipantPersonId({ participantId })).toBe(olderId);
  });

  it('links past calls when a person gains the phone and releases them when they lose it', async () => {
    const { callId, participantId } = await createCallWithParticipant({
      handle: '+33 7 71 93 46 28',
    });

    expect(await findParticipantPersonId({ participantId })).toBeNull();

    const hedyId = await createPerson({ firstName: 'Hedy', phones: NO_PHONES });

    await updatePersonPhones({
      personId: hedyId,
      phones: toFrenchPhones('771934628'),
    });

    expect(await findParticipantPersonId({ participantId })).toBe(hedyId);
    expect(await findTargetPersonIds({ callId })).toEqual([hedyId]);

    await updatePersonPhones({ personId: hedyId, phones: NO_PHONES });

    expect(await findParticipantPersonId({ participantId })).toBeNull();
    expect(await findTargetPersonIds({ callId })).toEqual([]);
  });

  it('unlinks the participant and removes the automatic target when the person is destroyed', async () => {
    const maryId = await createPerson({
      firstName: 'Mary',
      phones: toFrenchPhones('785362719'),
    });

    const { callId, participantId } = await createCallWithParticipant({
      handle: '+33785362719',
    });

    expect(await findParticipantPersonId({ participantId })).toBe(maryId);

    await destroyPerson({ personId: maryId });

    expect(await findParticipantPersonId({ participantId })).toBeNull();
    expect(await findTargetPersonIds({ callId })).toEqual([]);
  });

  it('keeps a target written through the API when a later reconciliation no longer derives it', async () => {
    const annieId = await createPerson({
      firstName: 'Annie',
      phones: toFrenchPhones('794517382'),
    });

    const { callId } = await createCallWithParticipant({
      handle: '+33794517382',
    });

    const [automaticTarget] = await findPersonTargets({ callId });

    expect(automaticTarget).toMatchObject({
      targetPersonId: annieId,
      isManuallyAssigned: false,
    });

    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'callTarget',
        objectMetadataPluralName: 'callTargets',
        gqlFields: 'id',
        data: [{ id: automaticTarget.id, callId, targetPersonId: annieId }],
        upsert: true,
      }),
    );

    expect(response.body.errors).toBeUndefined();

    await updatePersonPhones({ personId: annieId, phones: NO_PHONES });

    expect(await findPersonTargets({ callId })).toEqual([
      {
        id: automaticTarget.id,
        targetPersonId: annieId,
        isAutomaticallyAssigned: false,
        isManuallyAssigned: true,
      },
    ]);
  });
});
