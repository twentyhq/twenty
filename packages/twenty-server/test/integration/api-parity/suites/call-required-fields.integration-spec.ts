import { randomUUID } from 'node:crypto';

import { createManyOperation } from 'test/integration/graphql/utils/create-many-operation.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { updateOneOperation } from 'test/integration/graphql/utils/update-one-operation.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';

describe('Required call fields', () => {
  const callId = randomUUID();

  beforeAll(async () => {
    const response = await createOneOperation({
      objectMetadataSingularName: 'call',
      input: { id: callId, direction: 'OUTBOUND' },
      gqlFields: 'id direction status',
    });

    expect(response.data.createOneResponse).toEqual({
      id: callId,
      direction: 'OUTBOUND',
      status: 'RINGING',
    });
  });

  afterAll(async () => {
    await destroyOneOperation({
      objectMetadataSingularName: 'call',
      recordId: callId,
    });
  });

  it.each([
    { name: 'call', field: 'direction', input: { id: randomUUID() } },
    { name: 'callParticipant', field: 'role', input: { callId } },
  ])('requires $field on $name creation', async ({ name, field, input }) => {
    const { errors } = await createManyOperation({
      objectMetadataSingularName: name,
      objectMetadataPluralName: `${name}s`,
      data: [input],
      upsert: true,
      expectToFail: true,
    });

    expect(errors?.[0].message).toContain(field);

    await makeRestApiRequest({
      method: 'post',
      path: `/${name}s`,
      body: input,
    }).expect(400);
  });

  it('accepts retries of complete call and participant upserts', async () => {
    const call = { id: callId, direction: 'OUTBOUND' };
    const participant = { id: randomUUID(), callId, role: 'TO' };

    for (let attempt = 0; attempt < 2; attempt++) {
      const calls = await makeRestApiRequest({
        method: 'post',
        path: '/batch/calls?upsert=true',
        body: [call],
      }).expect(201);
      const participants = await makeRestApiRequest({
        method: 'post',
        path: '/batch/callParticipants?upsert=true',
        body: [participant],
      }).expect(201);

      expect(calls.body.data.createCalls).toMatchObject([call]);
      expect(participants.body.data.createCallParticipants).toMatchObject([
        participant,
      ]);
    }
  });

  it('preserves direction when updating only the status', async () => {
    const response = await updateOneOperation({
      objectMetadataSingularName: 'call',
      recordId: callId,
      input: { status: 'ANSWERED' },
      gqlFields: 'direction status',
    });

    expect(response.data.updateOneResponse).toEqual({
      direction: 'OUTBOUND',
      status: 'ANSWERED',
    });
  });
});
